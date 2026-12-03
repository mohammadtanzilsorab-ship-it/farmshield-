"""
FarmShield AI 2.0 - Inference Microservice
FastAPI + PyTorch + MobileNetV3

Responsibilities:
- Image quality validation (blur, brightness, dimensions, integrity)
- Crop disease classification via MobileNetV3 transfer learning
- Out-of-distribution / uncertainty handling
- Top-k predictions with calibrated-ish confidence

The class mapping is derived from the PlantVillage-style dataset
structure used during training (see model/train.py). If a trained
checkpoint is not present at model/farmshield_mobilenetv3.pt, the
service will still start and report `prediction_status: model_not_ready`
for every inference request so the rest of the platform can operate.

Run:
    uvicorn app.main:app --host 0.0.0.0 --port 8001
"""

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import io
import json
import logging
import os
import time

from .inference import (
    run_inference,
    validate_image_quality,
    ModelNotReadyError,
    MODEL_VERSION,
    CLASS_NAMES,
)
from .config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("farmshield-ai")

app = FastAPI(
    title="FarmShield AI 2.0 - Inference Service",
    version="2.0.0",
    description="PyTorch + MobileNetV3 crop disease inference microservice.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class QualityResult(BaseModel):
    status: str  # suitable|blurry|dark|bright|invalid|no_leaf|unknown
    blur_score: Optional[float] = None
    brightness: Optional[float] = None
    width: Optional[int] = None
    height: Optional[int] = None
    message: str


class PredictionItem(BaseModel):
    class_name: str
    confidence: float


class InferenceResponse(BaseModel):
    prediction_status: str  # supported|uncertain|unsupported|invalid|model_not_ready
    predicted_class: Optional[str] = None
    confidence: Optional[float] = None
    top_predictions: List[PredictionItem] = []
    image_quality: QualityResult
    model_version: str
    inference_time_ms: int
    crops_supported: List[str]


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "farmshield-ai-inference",
        "model_version": MODEL_VERSION,
        "classes_loaded": len(CLASS_NAMES),
        "model_ready": os.path.exists(settings.model_path),
    }


@app.get("/classes")
def classes():
    return {
        "model_version": MODEL_VERSION,
        "classes": CLASS_NAMES,
        "crops": sorted({c.split("___")[0] for c in CLASS_NAMES}),
    }


@app.post("/analyze", response_model=InferenceResponse)
async def analyze(file: UploadFile = File(...)):
    """Run image quality validation + disease inference."""
    start = time.time()
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty file upload.")

    # 1. Image quality validation
    try:
        quality = validate_image_quality(raw)
    except Exception as exc:
        logger.exception("Image validation failed")
        return InferenceResponse(
            prediction_status="invalid",
            image_quality=QualityResult(
                status="invalid",
                message=f"Image could not be processed: {exc}",
            ),
            model_version=MODEL_VERSION,
            inference_time_ms=int((time.time() - start) * 1000),
            crops_supported=sorted({c.split("___")[0] for c in CLASS_NAMES}),
        )

    quality_payload = quality.to_dict()

    # If image is clearly invalid, do not even run inference
    if quality.status == "invalid":
        return InferenceResponse(
            prediction_status="invalid",
            image_quality=QualityResult(**quality_payload),
            model_version=MODEL_VERSION,
            inference_time_ms=int((time.time() - start) * 1000),
            crops_supported=sorted({c.split("___")[0] for c in CLASS_NAMES}),
        )

    # 2. Inference
    try:
        result = run_inference(raw)
    except ModelNotReadyError as exc:
        logger.warning("Model not ready: %s", exc)
        return InferenceResponse(
            prediction_status="model_not_ready",
            image_quality=QualityResult(**quality_payload),
            model_version=MODEL_VERSION,
            inference_time_ms=int((time.time() - start) * 1000),
            crops_supported=sorted({c.split("___")[0] for c in CLASS_NAMES}),
        )
    except Exception as exc:
        logger.exception("Inference failed")
        return InferenceResponse(
            prediction_status="invalid",
            image_quality=QualityResult(**quality_payload),
            model_version=MODEL_VERSION,
            inference_time_ms=int((time.time() - start) * 1000),
            crops_supported=sorted({c.split("___")[0] for c in CLASS_NAMES}),
        )

    return InferenceResponse(
        prediction_status=result.prediction_status,
        predicted_class=result.predicted_class,
        confidence=result.confidence,
        top_predictions=result.top_predictions,
        image_quality=QualityResult(**quality_payload),
        model_version=MODEL_VERSION,
        inference_time_ms=int((time.time() - start) * 1000),
        crops_supported=sorted({c.split("___")[0] for c in CLASS_NAMES}),
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.port,
        log_level="info",
    )
