from __future__ import annotations
from datetime import datetime
from typing import Optional
from sqlmodel import SQLModel, Field

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    full_name: str
    phone: Optional[str] = None
    id_image_path: Optional[str] = None
    plate_image_path: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Detection(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    plate: str
    confidence: Optional[float] = None
    source: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    image_path: Optional[str] = None
    cropped_image_path: Optional[str] = None  # Cropped plate image
    user_id: Optional[int] = Field(default=None, foreign_key="user.id")
