FarmShield AI 2.0 — Model Evaluation
Architecture
Component
Value
Backbone	MobileNetV3-Small
Pretraining	ImageNet-1k (MobileNet_V3_Small_Weights.IMAGENET1K_V1)
Classifier head	Replaced Linear(in_features, 21)
Input size	224 × 224
Normalisation	ImageNet mean/std
Loss	CrossEntropy with label smoothing 0.05
Optimiser	AdamW, differential LR (head 3e-4, backbone 3e-5), weight decay 1e-4
Augmentation	RandomResizedCrop, RandomHorizontalFlip, RandomRotation(15), ColorJitter
Train/Val split	85/15, seed 42
Image size	224 × 224

Class mapping (21 classes across 4 crops)
See mini-services/ai-service/app/inference.py for the canonical list:

Tomato (10): Bacterial_spot, Early_blight, Healthy, Late_blight,
Leaf_Mold, Septoria_leaf_spot, Spider_mites, Target_Spot,
Tomato_mosaic_virus, Tomato_Yellow_Leaf_Curl_Virus
Potato (3): Early_blight, Healthy, Late_blight
Corn (4): Cercospora_leaf_spot_Gray_leaf_spot, Common_rust, Healthy,
Northern_Leaf_Blight
Rice (4): Brown_Spot, Healthy, Leaf_Blast, Sheath_Blight
Datasets
To reproduce training you need:

PlantVillage dataset — Hughes & Salathé (2015).
Source: https://www.plantvillage.org or the Kaggle
abdallahalidev/plantvillage-dataset mirror.
License: CC BY-SA 4.0 (Penn State Extension).
Use the Tomato, Potato and Corn color/ subset.
Rice Leaf Disease dataset — Kaggle
minhhuy2810/rice-leaf-diseases, containing the four classes used
above.
The training script does NOT download datasets automatically. Place the
images under mini-services/ai-service/data/raw/<CLASS_NAME>/*.jpg with
folder names matching CLASS_NAMES exactly.

Uncertainty handling (inference time)
The inference pipeline never blindly trusts the softmax score. Two
thresholds (configurable via env vars):

Threshold
Default
Effect
CONFIDENCE_THRESHOLD	0.55	Top-1 confidence below this → uncertain
OOD_MARGIN_THRESHOLD	0.20	Top-1 minus top-2 margin below this AND top-1 < 0.75 → uncertain

A supported prediction requires BOTH:

Top-1 confidence ≥ 0.55
(margin ≥ 0.20 OR top-1 ≥ 0.75)
Everything else is flagged uncertain and routed to the expert-
consultation advisory rather than a specific disease entry.

Known limitations
Softmax confidence is not calibrated probability. The thresholds
above are heuristic. For a production deployment, fit a temperature
scaler on a held-out validation set:
python
# Pseudocode — not in the repo
temperature = torch.nn.Parameter(torch.ones(1))
optim = torch.optim.Adam([temperature], lr=0.01)
for xb, yb in val_loader:
    logits = model(xb)
    loss = F.cross_entropy(logits / temperature, yb)
    ...
PlantVillage images are captured under controlled conditions.
Real field images have varied lighting, angles and backgrounds, which
typically reduces real-world accuracy by 10-20 percentage points
compared to the validation set.
Class imbalance. PlantVillage has different numbers of images per
class. Some classes (e.g. Tomato___Target_Spot) have fewer samples and
will be harder to learn.
Rice classes require a separate dataset. Without the Rice Leaf
Disease dataset, the model cannot reliably distinguish rice conditions
even after training.
No Grad-CAM yet. Explainability via Grad-CAM is described in the
README as an optional addition; the inference pipeline does not
currently produce heatmaps.
Evaluation protocol
When you complete training, the script writes model_card.json next to
the checkpoint. The card includes:

json
{
  "model_version": "farmshield-mobilenetv3-v2.0.0",
  "architecture": "MobileNetV3-Small",
  "transfer_learning": true,
  "pretrained_on": "ImageNet-1k",
  "fine_tuned_on": "PlantVillage (Tomato/Potato/Corn) + Rice Leaf Disease",
  "classes": [...],
  "best_val_acc": 0.94,
  "epochs": 12,
  "history": [
    { "epoch": 1, "train_loss": ..., "train_acc": ..., "val_loss": ..., "val_acc": ... },
    ...
  ],
  "notes": "Validation accuracy is reported on a held-out split. ..."
}
For a hackathon demonstration, report:

Validation accuracy (best_val_acc).
Per-class precision / recall (compute from the validation set with
sklearn.metrics.classification_report).
Confusion matrix (sklearn.metrics.confusion_matrix).
Calibration curve (sklearn.calibration.calibration_curve) to show
whether softmax outputs are well-calibrated.
Reproducing a baseline without training
If you cannot download the datasets and run training, the platform still
demonstrates the complete pipeline:

The AI service starts and reports model_ready: false on /health.
Every /analyze request returns prediction_status: "model_not_ready"
with the image quality result populated.
The advisory engine routes to expert consultation with KVK + IARI
sources.
This is by design — no fake predictions are ever produced.
