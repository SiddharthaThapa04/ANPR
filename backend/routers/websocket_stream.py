"""
WebSocket endpoint for real-time license plate detection streaming.
Handles base64-encoded frames, duplicate detection cooldown, and async inference.
"""
import asyncio
import base64
import logging
import time
from typing import Dict
from uuid import uuid4
from datetime import datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from sqlmodel import Session
import cv2
import numpy as np

from database import engine
from models import Detection
from ml.inference import detect_plates_from_array

logger = logging.getLogger(__name__)

router = APIRouter(tags=["websocket"])

# In-memory cooldown tracker: {plate_text: last_seen_timestamp}
plate_cooldowns: Dict[str, float] = {}

# Default configuration
DEFAULT_COOLDOWN_SECONDS = 30


class ConnectionManager:
    """Manages active WebSocket connections."""

    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections[client_id] = websocket
        logger.info(f"Client connected: {client_id}")

    def disconnect(self, client_id: str):
        if client_id in self.active_connections:
            del self.active_connections[client_id]
            logger.info(f"Client disconnected: {client_id}")

    async def send_json(self, client_id: str, data: dict):
        if client_id in self.active_connections:
            try:
                await self.active_connections[client_id].send_json(data)
            except Exception as e:
                logger.error(f"Failed to send to {client_id}: {e}")


manager = ConnectionManager()


def is_plate_in_cooldown(plate: str, cooldown_seconds: float) -> bool:
    """Check if a plate is still in cooldown period."""
    if plate in plate_cooldowns:
        elapsed = time.time() - plate_cooldowns[plate]
        return elapsed < cooldown_seconds
    return False


def update_plate_cooldown(plate: str):
    """Update the last-seen timestamp for a plate."""
    plate_cooldowns[plate] = time.time()


def decode_base64_frame(base64_data: str) -> np.ndarray:
    """Decode base64 string to OpenCV image array."""
    # Remove data URL prefix if present (e.g., "data:image/jpeg;base64,")
    if "," in base64_data:
        base64_data = base64_data.split(",")[1]

    image_bytes = base64.b64decode(base64_data)
    nparr = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    return image


def process_frame(
    base64_data: str,
    cooldown_seconds: float,
    save_to_db: bool
) -> dict:
    """
    Process a single frame for plate detection.
    This runs in a thread pool executor to avoid blocking.
    """
    try:
        # Decode frame
        image = decode_base64_frame(base64_data)
        if image is None:
            return {"type": "error", "message": "Failed to decode image"}

        # Run ML inference (blocking operation)
        detected_plates = detect_plates_from_array(image)

        # Filter and mark plates based on cooldown
        new_detections = []
        for plate_data in detected_plates:
            plate_text = plate_data.get("plate", "")

            if plate_text and plate_text != "UNKNOWN":
                if not is_plate_in_cooldown(plate_text, cooldown_seconds):
                    update_plate_cooldown(plate_text)
                    plate_data["is_new"] = True
                    new_detections.append(plate_data)
                else:
                    plate_data["is_new"] = False
                    plate_data["in_cooldown"] = True
            else:
                plate_data["is_new"] = False

        # Save new detections to database (optional)
        saved_ids = []
        if save_to_db and new_detections:
            with Session(engine) as session:
                for plate_data in new_detections:
                    if plate_data.get("is_new"):
                        det = Detection(
                            plate=plate_data["plate"],
                            confidence=plate_data.get("confidence"),
                            source="realtime",
                            user_id=None
                        )
                        session.add(det)
                        session.commit()
                        session.refresh(det)
                        saved_ids.append(det.id)
                        plate_data["db_id"] = det.id

        return {
            "type": "detection",
            "timestamp": datetime.utcnow().isoformat(),
            "plates": detected_plates,  # All detected plates (with bbox for overlay)
            "new_detections": new_detections,  # Only new ones (not in cooldown)
            "saved_count": len(saved_ids)
        }

    except Exception as e:
        logger.error(f"Processing error: {e}")
        return {"type": "error", "message": str(e)}


@router.websocket("/ws/stream")
async def websocket_stream(
    websocket: WebSocket,
    cooldown: int = Query(DEFAULT_COOLDOWN_SECONDS, description="Cooldown in seconds"),
    save_to_db: bool = Query(True, description="Save detections to database")
):
    """
    WebSocket endpoint for real-time plate detection.

    Client sends: {"type": "frame", "data": "<base64-jpeg>"}
    Server responds: {"type": "detection", "plates": [...], "timestamp": "..."}
    """
    client_id = str(uuid4())
    await manager.connect(websocket, client_id)

    # Send connection acknowledgment
    await manager.send_json(client_id, {
        "type": "connected",
        "client_id": client_id,
        "cooldown_seconds": cooldown
    })

    try:
        while True:
            # Receive message from client
            data = await websocket.receive_json()

            if data.get("type") == "frame":
                frame_data = data.get("data")
                if not frame_data:
                    continue

                try:
                    # Run detection in executor to handle blocking ML inference
                    loop = asyncio.get_event_loop()
                    result = await loop.run_in_executor(
                        None,  # Uses default ThreadPoolExecutor
                        process_frame,
                        frame_data,
                        float(cooldown),
                        save_to_db
                    )

                    await manager.send_json(client_id, result)

                except Exception as e:
                    logger.error(f"Frame processing error: {e}")
                    await manager.send_json(client_id, {
                        "type": "error",
                        "message": str(e)
                    })

            elif data.get("type") == "ping":
                await manager.send_json(client_id, {"type": "pong"})

            elif data.get("type") == "clear_cooldown":
                # Allow client to clear cooldown for a specific plate or all
                plate = data.get("plate")
                if plate:
                    plate_cooldowns.pop(plate, None)
                else:
                    plate_cooldowns.clear()
                await manager.send_json(client_id, {"type": "cooldown_cleared"})

    except WebSocketDisconnect:
        manager.disconnect(client_id)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(client_id)
