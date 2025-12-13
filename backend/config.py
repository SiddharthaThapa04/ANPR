"""
Application Configuration
Loads settings from environment variables with sensible defaults
"""
import os
from typing import Optional, Tuple


class Settings:
    """Application settings loaded from environment variables"""

    # ML Model Configuration
    CONFIDENCE_THRESHOLD: float = float(os.getenv("CONFIDENCE_THRESHOLD", "0.25"))
    MIN_CONFIDENCE_FOR_OCR: float = float(os.getenv("MIN_CONFIDENCE_FOR_OCR", "0.3"))

    # OCR Configuration
    OCR_GPU_ENABLED: bool = os.getenv("OCR_GPU_ENABLED", "true").lower() == "true"

    # Visualization Configuration
    SAVE_ANNOTATED_IMAGES: bool = os.getenv("SAVE_ANNOTATED_IMAGES", "true").lower() == "true"
    ANNOTATED_IMAGE_DIR: str = os.getenv("ANNOTATED_IMAGE_DIR", "media/annotated")
    BBOX_COLOR: Tuple[int, int, int] = tuple(
        map(int, os.getenv("BBOX_COLOR", "0,255,0").split(","))
    )  # BGR format for OpenCV
    BBOX_THICKNESS: int = int(os.getenv("BBOX_THICKNESS", "2"))

    # Plate Validation
    VALIDATE_PLATE_FORMAT: bool = os.getenv("VALIDATE_PLATE_FORMAT", "true").lower() == "true"
    STRICT_VALIDATION: bool = os.getenv("STRICT_VALIDATION", "false").lower() == "true"

    @classmethod
    def get(cls):
        """Get settings instance"""
        return cls()

    @classmethod
    def summary(cls):
        """Print configuration summary"""
        print("=" * 60)
        print("PlateWatch Configuration")
        print("=" * 60)
        print(f"Confidence Threshold: {cls.CONFIDENCE_THRESHOLD}")
        print(f"Min Confidence for OCR: {cls.MIN_CONFIDENCE_FOR_OCR}")
        print(f"OCR GPU Enabled: {cls.OCR_GPU_ENABLED}")
        print(f"Save Annotated Images: {cls.SAVE_ANNOTATED_IMAGES}")
        print(f"Annotated Image Dir: {cls.ANNOTATED_IMAGE_DIR}")
        print(f"BBox Color (BGR): {cls.BBOX_COLOR}")
        print(f"BBox Thickness: {cls.BBOX_THICKNESS}")
        print(f"Validate Plate Format: {cls.VALIDATE_PLATE_FORMAT}")
        print(f"Strict Validation: {cls.STRICT_VALIDATION}")
        print("=" * 60)


# Global settings instance
settings = Settings()
