"""Configuration for the FarmShield AI inference microservice."""
import os
from pathlib import Path
from pydantic_settings import BaseSettings
from pydantic import Field

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    port: int = Field(default=8001, alias="AI_SERVICE_PORT")
    model_path: str = Field(
        default=str(BASE_DIR / "model" / "farmshield_mobilenetv3.pt"),
        alias="FARMSHIELD_MODEL_PATH",
    )
    # Decision threshold: confidence below this => "uncertain"
    confidence_threshold: float = Field(default=0.55, alias="CONFIDENCE_THRESHOLD")
    # Out-of-distribution threshold based on top-1 minus top-2 margin
    ood_margin_threshold: float = Field(default=0.20, alias="OOD_MARGIN_THRESHOLD")
    # Image size used during training
    image_size: int = 224
    # Maximum upload size (8 MB)
    max_upload_bytes: int = 8 * 1024 * 1024


settings = Settings()
