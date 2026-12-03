"""
FarmShield AI 2.0 — Class mapping, model architecture, inference logic.

Class names follow the PlantVillage-style convention:
    <Crop>___<Condition>

The 24 classes below cover four crops (Tomato, Potato, Corn, Rice) with
conditions that are commonly present in publicly available PlantVillage-
style datasets. The exact class list MUST match the directory layout
used by model/train.py.
"""
from __future__ import annotations

import io
import json
import logging
import os
from dataclasses import dataclass
from typing import List, Optional, Tuple

import numpy as np
from PIL import Image, ImageStat

import torch
import torch.nn.functional as F
from torchvision import transforms
from torchvision.models import mobilenet_v3_small, MobileNet_V3_Small_Weights

from .config import settings

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Class mapping
# ---------------------------------------------------------------------------
CLASS_NAMES: List[str] = [
    # Tomato (10)
    "Tomato___Bacterial_spot",
    "Tomato___Early_blight",
    "Tomato___Healthy",
    "Tomato___Late_blight",
    "Tomato___Leaf_Mold",
    "Tomato___Septoria_leaf_spot",
    "Tomato___Spider_mites_Two-spotted_spider_mite",
    "Tomato___Target_Spot",
    "Tomato___Tomato_mosaic_virus",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    # Potato (3)
    "Potato___Early_blight",
    "Potato___Healthy",
    "Potato___Late_blight",
    # Corn / Maize (4)
    "Corn___Cercospora_leaf_spot_Gray_leaf_spot",
    "Corn___Common_rust",
    "Corn___Healthy",
    "Corn___Northern_Leaf_Blight",
    # Rice (4) — added for FarmShield 2.0; requires a Rice Image Dataset
    # (e.g. the Kaggle "Rice Leaf Disease" dataset) to be trained.
    "Rice___Brown_Spot",
    "Rice___Healthy",
    "Rice___Leaf_Blast",
    "Rice___Sheath_Blight",
]

MODEL_VERSION = "farmshield-mobilenetv3-v2.0.0"
NUM_CLASSES = len(CLASS_NAMES)


# ---------------------------------------------------------------------------
# Image quality validation
# ---------------------------------------------------------------------------
@dataclass
class QualityResult:
    status: str  # suitable|blurry|dark|bright|invalid|no_leaf|unknown
    blur_score: Optional[float] = None
    brightness: Optional[float] = None
    width: Optional[int] = None
    height: Optional[int] = None
    message: str = ""

    def to_dict(self) -> dict:
        return {
            "status": self.status,
            "blur_score": self.blur_score,
            "brightness": self.brightness,
            "width": self.width,
            "height": self.height,
            "message": self.message,
        }


def _variance_of_laplacian(gray: np.ndarray) -> float:
    """Approximate variance of Laplacian for blur detection (OpenCV-free)."""
    # Use a 3x3 Laplacian kernel via numpy convolution on a downscaled
    # grayscale image for speed.
    kernel = np.array([[0, 1, 0], [1, -4, 1], [0, 1, 0]], dtype=np.float32)
    h, w = gray.shape
    if h < 5 or w < 5:
        return 0.0
    # Downscale for speed
    step = max(1, min(h, w) // 256)
    small = gray[::step, ::step].astype(np.float32)
    # Pad
    padded = np.pad(small, ((1, 1), (1, 1)), mode="edge")
    out = np.zeros_like(small)
    for dy in range(3):
        for dx in range(3):
            out += kernel[dy, dx] * padded[dy : dy + small.shape[0], dx : dx + small.shape[1]]
    var = float(np.var(out))
    return var


def validate_image_quality(raw: bytes) -> QualityResult:
    """Validate that an uploaded image is suitable for inference.

    Checks (with explicitly limited claims):
      - File can be decoded by PIL (integrity)
      - File format is JPEG / PNG / WEBP
      - Minimum and maximum dimensions
      - Brightness (mean)
      - Blurriness (variance of Laplacian)

    NOTE: We do NOT claim to reliably detect whether an image contains a
    leaf. The `no_leaf` status is reserved for very low entropy / mostly
    uniform images, which we flag conservatively.
    """
    # Capture format BEFORE verify() resets it.
    try:
        probe = Image.open(io.BytesIO(raw))
        fmt = (probe.format or "").upper()
    except Exception as exc:
        return QualityResult(
            status="invalid",
            message=f"Image file is corrupted or unsupported: {exc}",
        )

    if fmt not in {"JPEG", "PNG", "WEBP", "JPG"}:
        return QualityResult(
            status="invalid",
            message=f"Unsupported format '{fmt}'. Use JPEG, PNG or WEBP.",
        )

    # Full verify pass
    try:
        verify_img = Image.open(io.BytesIO(raw))
        verify_img.verify()
    except Exception as exc:
        return QualityResult(
            status="invalid",
            message=f"Image file failed integrity check: {exc}",
        )

    try:
        img = Image.open(io.BytesIO(raw))
        img = img.convert("RGB")
    except Exception as exc:
        return QualityResult(
            status="invalid",
            message=f"Image could not be decoded to RGB: {exc}",
        )

    width, height = img.size
    if width < 128 or height < 128:
        return QualityResult(
            status="invalid",
            width=width,
            height=height,
            message=f"Image too small ({width}x{height}). Minimum 128x128.",
        )
    if width > 4096 or height > 4096:
        return QualityResult(
            status="invalid",
            width=width,
            height=height,
            message=f"Image too large ({width}x{height}). Maximum 4096x4096.",
        )

    # Brightness
    stat = ImageStat.Stat(img)
    brightness = float(np.mean(stat.mean))
    if brightness < 25:
        return QualityResult(
            status="dark",
            brightness=brightness,
            width=width,
            height=height,
            message="Lighting is insufficient. Please capture again in daylight.",
        )
    if brightness > 240:
        return QualityResult(
            status="bright",
            brightness=brightness,
            width=width,
            height=height,
            message="Image appears overexposed. Reduce lighting or change angle.",
        )

    # Blur via variance of Laplacian on grayscale
    gray = np.array(img.convert("L"))
    blur_score = _variance_of_laplacian(gray)
    if blur_score < 30:
        return QualityResult(
            status="blurry",
            blur_score=blur_score,
            brightness=brightness,
            width=width,
            height=height,
            message="Image appears blurry. Hold the camera steady and refocus.",
        )

    # Conservatively flag images that are nearly uniform (no real subject)
    pixel_std = float(np.std(np.array(img)))
    if pixel_std < 8:
        return QualityResult(
            status="no_leaf",
            blur_score=blur_score,
            brightness=brightness,
            width=width,
            height=height,
            message="Image has very little detail. Ensure the leaf fills most of the frame.",
        )

    return QualityResult(
        status="suitable",
        blur_score=blur_score,
        brightness=brightness,
        width=width,
        height=height,
        message="Image is suitable for analysis.",
    )


# ---------------------------------------------------------------------------
# Model loading + inference
# ---------------------------------------------------------------------------
class ModelNotReadyError(RuntimeError):
    """Raised when no trained checkpoint is available."""


@dataclass
class InferenceResult:
    prediction_status: str
    predicted_class: Optional[str]
    confidence: Optional[float]
    top_predictions: List[dict]


_model = None
_device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
_transform = transforms.Compose(
    [
        transforms.Resize((settings.image_size, settings.image_size)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ]
)


def _load_model() -> torch.nn.Module:
    """Load MobileNetV3 with transfer learning. Raises ModelNotReadyError
    if no trained checkpoint is available."""
    global _model
    if _model is not None:
        return _model

    # Build architecture
    model = mobilenet_v3_small(weights=None)
    # Replace classifier head for our class count
    in_features = model.classifier[-1].in_features
    model.classifier[-1] = torch.nn.Linear(in_features, NUM_CLASSES)

    if not os.path.exists(settings.model_path):
        logger.warning(
            "No trained checkpoint found at %s. Service will report "
            "model_not_ready for inference requests. Run model/train.py "
            "to produce a checkpoint.",
            settings.model_path,
        )
        raise ModelNotReadyError(
            "Trained model checkpoint not available. Run model/train.py first."
        )

    state = torch.load(settings.model_path, map_location=_device)
    if isinstance(state, dict) and "state_dict" in state:
        state = state["state_dict"]
    model.load_state_dict(state)
    model.eval()
    model.to(_device)
    _model = model
    logger.info("Model loaded from %s on %s", settings.model_path, _device)
    return _model


def _preprocess(raw: bytes) -> torch.Tensor:
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    tensor = _transform(img).unsqueeze(0)
    return tensor.to(_device)


def run_inference(raw: bytes) -> InferenceResult:
    """Run MobileNetV3 inference with uncertainty handling."""
    model = _load_model()  # may raise ModelNotReadyError
    tensor = _preprocess(raw)

    with torch.no_grad():
        logits = model(tensor)
        probs = F.softmax(logits, dim=1)[0]

    # Confidence + class
    top_probs, top_idx = torch.topk(probs, k=min(5, NUM_CLASSES))
    top_predictions = [
        {
            "class_name": CLASS_NAMES[int(i)],
            "confidence": float(p),
        }
        for p, i in zip(top_probs.tolist(), top_idx.tolist())
    ]
    top1 = top_predictions[0]
    top2 = top_predictions[1] if len(top_predictions) > 1 else {"confidence": 0.0}
    margin = top1["confidence"] - top2["confidence"]

    # Uncertainty handling
    if top1["confidence"] < settings.confidence_threshold:
        status = "uncertain"
    elif margin < settings.ood_margin_threshold and top1["confidence"] < 0.75:
        # Low margin between top-1 and top-2 → ambiguous
        status = "uncertain"
    else:
        status = "supported"

    return InferenceResult(
        prediction_status=status,
        predicted_class=top1["class_name"],
        confidence=top1["confidence"],
        top_predictions=top_predictions,
    )
