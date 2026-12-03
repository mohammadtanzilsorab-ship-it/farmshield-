"""
FarmShield AI 2.0 — Transfer learning training pipeline for MobileNetV3.

This script implements the full training pipeline. It expects a dataset
directory laid out as ImageFolder folders:

    data/raw/
        Tomato___Bacterial_spot/
            *.jpg
        Tomato___Early_blight/
            *.jpg
        ...
        Rice___Sheath_Blight/
            *.jpg

Class folder names MUST match `app.inference.CLASS_NAMES` exactly.

Recommended public datasets (download separately, this script does NOT
download them automatically):
    - PlantVillage dataset (Tomato + Potato + Corn subset)
      Hughes & Salathé (2015), https://www.plantvillage.org or
      the Kaggle "plantvillage dataset" mirror.
    - Rice Leaf Disease dataset (Kaggle, "Rice Leaf Diseases")
      for the 4 Rice classes used here.

Usage:
    pip install torch torchvision pillow scikit-learn
    # Place images under data/raw/<class_name>/*.jpg
    python -m model.train --epochs 12 --batch-size 32

The trained checkpoint is written to model/farmshield_mobilenetv3.pt
and immediately usable by the inference service.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

import torch
import torch.nn as nn
from torch.utils.data import DataLoader, random_split
from torchvision import datasets, models, transforms

from app.inference import CLASS_NAMES, NUM_CLASSES, MODEL_VERSION
from app.config import settings

DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "raw"
MODEL_OUT = Path(settings.model_path)


def build_model() -> nn.Module:
    model = models.mobilenet_v3_small(weights=models.MobileNet_V3_Small_Weights.IMAGENET1K_V1)
    in_features = model.classifier[-1].in_features
    model.classifier[-1] = nn.Linear(in_features, NUM_CLASSES)
    return model


def get_transforms():
    train_t = transforms.Compose(
        [
            transforms.RandomResizedCrop(settings.image_size),
            transforms.RandomHorizontalFlip(),
            transforms.RandomRotation(15),
            transforms.ColorJitter(0.2, 0.2, 0.2, 0.05),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ]
    )
    val_t = transforms.Compose(
        [
            transforms.Resize((settings.image_size, settings.image_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ]
    )
    return train_t, val_t


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--epochs", type=int, default=12)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--lr", type=float, default=3e-4)
    args = parser.parse_args()

    if not DATA_DIR.exists():
        raise FileNotFoundError(
            f"Dataset directory {DATA_DIR} does not exist. "
            "Download PlantVillage + Rice Leaf Disease datasets and "
            "arrange them as data/raw/<CLASS_NAME>/*.jpg. See model/README.md."
        )

    train_t, val_t = get_transforms()
    full = datasets.ImageFolder(str(DATA_DIR), transform=train_t)
    # Sanity-check class mapping
    expected = set(CLASS_NAMES)
    found = set(full.classes)
    if expected != found:
        missing = expected - found
        extra = found - expected
        raise RuntimeError(
            f"Class mismatch.\nMissing: {missing}\nUnexpected: {extra}\n"
            f"Ensure folder names match CLASS_NAMES exactly."
        )

    # Re-map to canonical order
    full.class_to_idx = {c: CLASS_NAMES.index(c) for c in CLASS_NAMES}
    # Build train/val split
    n_val = max(1, int(0.15 * len(full)))
    n_train = len(full) - n_val
    train_ds, val_ds = random_split(
        full, [n_train, n_val], generator=torch.Generator().manual_seed(42)
    )
    val_ds.dataset.transform = val_t

    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True, num_workers=2)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False, num_workers=2)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = build_model().to(device)

    # Loss + optimizer (differential LR: head higher, backbone lower)
    head_params = list(model.classifier.parameters())
    backbone_params = [p for p in model.parameters() if id(p) not in {id(p) for p in head_params}]
    optimizer = torch.optim.AdamW(
        [
            {"params": backbone_params, "lr": args.lr * 0.1},
            {"params": head_params, "lr": args.lr},
        ],
        weight_decay=1e-4,
    )
    criterion = nn.CrossEntropyLoss(label_smoothing=0.05)

    best_val_acc = 0.0
    history = []
    for epoch in range(args.epochs):
        model.train()
        train_loss = 0.0
        train_correct = 0
        for xb, yb in train_loader:
            xb, yb = xb.to(device), yb.to(device)
            optimizer.zero_grad()
            out = model(xb)
            loss = criterion(out, yb)
            loss.backward()
            optimizer.step()
            train_loss += loss.item() * xb.size(0)
            train_correct += (out.argmax(1) == yb).sum().item()
        train_loss /= n_train
        train_acc = train_correct / n_train

        # Validation
        model.eval()
        val_loss = 0.0
        val_correct = 0
        with torch.no_grad():
            for xb, yb in val_loader:
                xb, yb = xb.to(device), yb.to(device)
                out = model(xb)
                loss = criterion(out, yb)
                val_loss += loss.item() * xb.size(0)
                val_correct += (out.argmax(1) == yb).sum().item()
        val_loss /= n_val
        val_acc = val_correct / n_val
        history.append(
            {
                "epoch": epoch + 1,
                "train_loss": train_loss,
                "train_acc": train_acc,
                "val_loss": val_loss,
                "val_acc": val_acc,
            }
        )
        print(
            f"Epoch {epoch+1}/{args.epochs} "
            f"train_loss={train_loss:.4f} train_acc={train_acc:.3f} "
            f"val_loss={val_loss:.4f} val_acc={val_acc:.3f}"
        )

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
            torch.save(
                {
                    "state_dict": model.state_dict(),
                    "model_version": MODEL_VERSION,
                    "val_acc": val_acc,
                    "classes": CLASS_NAMES,
                },
                str(MODEL_OUT),
            )

    # Write a small evaluation card
    eval_path = MODEL_OUT.parent / "model_card.json"
    eval_path.write_text(
        json.dumps(
            {
                "model_version": MODEL_VERSION,
                "architecture": "MobileNetV3-Small",
                "transfer_learning": True,
                "pretrained_on": "ImageNet-1k",
                "fine_tuned_on": "PlantVillage (Tomato/Potato/Corn) + Rice Leaf Disease",
                "classes": CLASS_NAMES,
                "best_val_acc": best_val_acc,
                "epochs": args.epochs,
                "history": history,
                "notes": (
                    "Validation accuracy is reported on a held-out split. "
                    "Calibration and out-of-distribution detection are "
                    "applied at inference time (see app.inference.run_inference)."
                ),
            },
            indent=2,
        )
    )
    print(f"\nDone. Best val acc: {best_val_acc:.3f}. Checkpoint at {MODEL_OUT}")


if __name__ == "__main__":
    main()
