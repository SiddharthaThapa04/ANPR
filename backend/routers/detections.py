import os
import io
import csv
import logging
from uuid import uuid4
from datetime import datetime
from typing import List, Dict, Optional
from fastapi import APIRouter, Depends, File, Query, UploadFile, HTTPException, Body
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlmodel import Session, select, func
from database import get_session
from models import Detection, User
from ml.inference import detect_plates

# Configure logging
logger = logging.getLogger(__name__)

router = APIRouter(tags=["detections"])

@router.post("/analyze/image")
async def analyze_image(
    file: UploadFile = File(...),
    confidence_threshold: float = Query(None, description="Override default confidence threshold (0.0-1.0)", ge=0.0, le=1.0),
    save_visualization: bool = Query(True, description="Save and return annotated images with bounding boxes"),
    session: Session = Depends(get_session)
):
    """
    Analyze uploaded image for license plate detection using YOLO model.
    Creates separate detection records for each plate found.

    Query Parameters:
        confidence_threshold: Optional override for minimum confidence (0.0-1.0)
        save_visualization: Whether to save and return annotated images with bounding boxes

    Returns:
        Array of detections with plate text, confidence, timestamp, and optional annotated image URLs
    """
    # Save uploaded image
    os.makedirs("media/plates", exist_ok=True)
    ext = os.path.splitext(file.filename)[1] or ".jpg"
    filename = f"plate_{uuid4().hex}{ext}"
    save = os.path.join("media", "plates", filename)

    with open(save, "wb") as f:
        f.write(await file.read())

    logger.info(f"Image saved: {save}")

    # Run ML inference with optional parameters
    try:
        detected_plates = detect_plates(
            save,
            confidence_threshold=confidence_threshold,
            save_visualization=save_visualization
        )
    except Exception as e:
        logger.error(f"ML inference failed: {e}")
        detected_plates = []

    # Handle no detections
    if not detected_plates:
        logger.info("No plates detected, creating NO_PLATE_DETECTED record")
        det = Detection(
            plate="NO_PLATE_DETECTED",
            confidence=0.0,
            source="upload",
            image_path=f"/media/plates/{filename}",
            user_id=None,
        )
        session.add(det)
        session.commit()
        session.refresh(det)

        return [{
            "id": det.id,
            "plate": det.plate,
            "confidence": det.confidence,
            "source": det.source,
            "timestamp": det.timestamp,
            "plate_image_url": det.image_path,
            "user_id": None,
            "user_name": None,
            "user_id_image_url": None
        }]

    # Create detection records for each detected plate
    results = []
    for plate_data in detected_plates:
        # Get cropped plate URL if available
        cropped_url = None
        if 'cropped_plate_path' in plate_data and plate_data['cropped_plate_path']:
            cropped_path = plate_data['cropped_plate_path']
            if 'media' in cropped_path:
                rel_path = cropped_path.replace('\\', '/').split('media/')[-1]
                cropped_url = f"/media/{rel_path}"

        det = Detection(
            plate=plate_data['plate'],
            confidence=plate_data['confidence'],
            source="upload",
            image_path=f"/media/plates/{filename}",
            cropped_image_path=cropped_url,
            user_id=None,
        )
        session.add(det)
        session.commit()
        session.refresh(det)

        result = {
            "id": det.id,
            "plate": det.plate,
            "confidence": det.confidence,
            "source": det.source,
            "timestamp": det.timestamp,
            "plate_image_url": det.image_path,
            "user_id": None,
            "user_name": None,
            "user_id_image_url": None
        }

        # Add annotated image URL if available
        if 'annotated_image' in plate_data:
            # Convert absolute path to relative URL
            annotated_path = plate_data['annotated_image']
            # Extract path after 'media/' for URL
            if 'media' in annotated_path:
                rel_path = annotated_path.replace('\\', '/').split('media/')[-1]
                result['annotated_image_url'] = f"/media/{rel_path}"
                logger.debug(f"Added annotated image URL: {result['annotated_image_url']}")

        # Add bbox coordinates for reference
        if 'bbox' in plate_data:
            result['bbox'] = plate_data['bbox']

        # Add cropped plate image URL if available
        if 'cropped_plate_path' in plate_data and plate_data['cropped_plate_path']:
            cropped_path = plate_data['cropped_plate_path']
            # Convert absolute path to relative URL
            if 'media' in cropped_path:
                rel_path = cropped_path.replace('\\', '/').split('media/')[-1]
                result['cropped_plate_url'] = f"/media/{rel_path}"
                logger.debug(f"Added cropped plate URL: {result['cropped_plate_url']}")

        results.append(result)

        logger.info(f"Created detection record: ID={det.id}, Plate={det.plate}, Confidence={det.confidence}")

    return results

@router.get("/search")
def search_detections(
    plate: str = Query("", description="Filter by plate text (partial match)"),
    date_from: Optional[datetime] = Query(None, description="Start date filter (ISO format)"),
    date_to: Optional[datetime] = Query(None, description="End date filter (ISO format)"),
    user_id: Optional[int] = Query(None, description="Filter by owner ID"),
    source: Optional[str] = Query(None, description="Filter by source type"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    session: Session = Depends(get_session)
):
    """
    Search detections with advanced filters and pagination.

    Returns paginated results with total count for UI pagination controls.
    """
    # Build base query with filters
    stmt = select(Detection, User).join(User, User.id == Detection.user_id, isouter=True)

    # Apply filters
    if plate:
        stmt = stmt.where(Detection.plate.contains(plate))
    if date_from:
        stmt = stmt.where(Detection.timestamp >= date_from)
    if date_to:
        stmt = stmt.where(Detection.timestamp <= date_to)
    if user_id is not None:
        stmt = stmt.where(Detection.user_id == user_id)
    if source:
        stmt = stmt.where(Detection.source == source)

    # Count total matching records (for pagination)
    count_stmt = select(func.count()).select_from(Detection)
    if plate:
        count_stmt = count_stmt.where(Detection.plate.contains(plate))
    if date_from:
        count_stmt = count_stmt.where(Detection.timestamp >= date_from)
    if date_to:
        count_stmt = count_stmt.where(Detection.timestamp <= date_to)
    if user_id is not None:
        count_stmt = count_stmt.where(Detection.user_id == user_id)
    if source:
        count_stmt = count_stmt.where(Detection.source == source)

    total = session.exec(count_stmt).one()

    # Apply ordering and pagination
    stmt = stmt.order_by(Detection.timestamp.desc())
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)

    rows = session.exec(stmt).all()

    items = []
    for det, user in rows:
        items.append({
            "id": det.id,
            "plate": det.plate,
            "confidence": det.confidence,
            "source": det.source,
            "timestamp": det.timestamp,
            "plate_image_url": det.cropped_image_path or det.image_path,  # Prefer cropped image
            "full_image_url": det.image_path,
            "user_id": user.id if user else None,
            "user_name": user.full_name if user else None,
            "user_id_image_url": user.id_image_path if user else None,
        })

    # Calculate total pages
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": total_pages
    }


@router.get("/export")
def export_detections(
    plate: str = Query("", description="Filter by plate text"),
    date_from: Optional[datetime] = Query(None),
    date_to: Optional[datetime] = Query(None),
    min_confidence: Optional[float] = Query(None, ge=0.0, le=1.0),
    source: Optional[str] = Query(None),
    session: Session = Depends(get_session)
):
    """
    Export filtered detections as CSV file.
    """
    # Build query with same filters as search
    stmt = select(Detection, User).join(User, User.id == Detection.user_id, isouter=True)

    if plate:
        stmt = stmt.where(Detection.plate.contains(plate))
    if date_from:
        stmt = stmt.where(Detection.timestamp >= date_from)
    if date_to:
        stmt = stmt.where(Detection.timestamp <= date_to)
    if min_confidence is not None:
        stmt = stmt.where(Detection.confidence >= min_confidence)
    if source:
        stmt = stmt.where(Detection.source == source)

    stmt = stmt.order_by(Detection.timestamp.desc())
    rows = session.exec(stmt).all()

    # Create CSV in memory
    output = io.StringIO()
    writer = csv.writer(output)

    # Header row
    writer.writerow(["ID", "Plate", "Confidence", "Source", "Timestamp", "Owner Name", "Owner ID"])

    # Data rows
    for det, user in rows:
        writer.writerow([
            det.id,
            det.plate,
            f"{det.confidence:.2f}" if det.confidence else "",
            det.source or "",
            det.timestamp.isoformat() if det.timestamp else "",
            user.full_name if user else "",
            user.id if user else ""
        ])

    output.seek(0)

    # Generate filename with timestamp
    filename = f"detections_export_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


# Pydantic models for request bodies
class DetectionCreate(BaseModel):
    plate: str
    confidence: Optional[float] = None
    source: Optional[str] = "manual"
    user_id: Optional[int] = None


class DetectionUpdate(BaseModel):
    plate: Optional[str] = None
    confidence: Optional[float] = None
    source: Optional[str] = None
    user_id: Optional[int] = None


@router.get("/detections")
def list_detections(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    session: Session = Depends(get_session)
):
    """
    List all detections with pagination.
    """
    # Count total
    count_stmt = select(func.count()).select_from(Detection)
    total = session.exec(count_stmt).one()

    # Get paginated results
    stmt = (
        select(Detection, User)
        .join(User, User.id == Detection.user_id, isouter=True)
        .order_by(Detection.timestamp.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = session.exec(stmt).all()

    items = []
    for det, user in rows:
        items.append({
            "id": det.id,
            "plate": det.plate,
            "confidence": det.confidence,
            "source": det.source,
            "timestamp": det.timestamp,
            "plate_image_url": det.cropped_image_path or det.image_path,  # Prefer cropped image
            "full_image_url": det.image_path,
            "user_id": user.id if user else None,
            "user_name": user.full_name if user else None,
            "user_id_image_url": user.id_image_path if user else None,
        })

    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": total_pages
    }


@router.post("/detections")
def create_detection(
    data: DetectionCreate,
    session: Session = Depends(get_session)
):
    """
    Create a new detection record manually.
    """
    det = Detection(
        plate=data.plate,
        confidence=data.confidence,
        source=data.source or "manual",
        user_id=data.user_id,
    )
    session.add(det)
    session.commit()
    session.refresh(det)

    logger.info(f"Created manual detection: ID={det.id}, Plate={det.plate}")

    return {
        "id": det.id,
        "plate": det.plate,
        "confidence": det.confidence,
        "source": det.source,
        "timestamp": det.timestamp,
        "plate_image_url": det.image_path,
        "user_id": det.user_id,
    }


@router.delete("/detections")
def delete_all_detections(session: Session = Depends(get_session)):
    """
    Delete all detection records.
    """
    stmt = select(Detection)
    detections = session.exec(stmt).all()
    count = len(detections)
    for det in detections:
        session.delete(det)
    session.commit()

    logger.info(f"Deleted all detections: {count} records")

    return {"message": f"Deleted {count} records", "count": count}


@router.get("/detections/{detection_id}")
def get_detection(
    detection_id: int,
    session: Session = Depends(get_session)
):
    """
    Get a single detection by ID.
    """
    stmt = (
        select(Detection, User)
        .join(User, User.id == Detection.user_id, isouter=True)
        .where(Detection.id == detection_id)
    )
    result = session.exec(stmt).first()

    if not result:
        raise HTTPException(status_code=404, detail="Detection not found")

    det, user = result
    return {
        "id": det.id,
        "plate": det.plate,
        "confidence": det.confidence,
        "source": det.source,
        "timestamp": det.timestamp,
        "plate_image_url": det.image_path,
        "user_id": user.id if user else None,
        "user_name": user.full_name if user else None,
        "user_id_image_url": user.id_image_path if user else None,
    }


@router.put("/detections/{detection_id}")
def update_detection(
    detection_id: int,
    data: DetectionUpdate,
    session: Session = Depends(get_session)
):
    """
    Update an existing detection record.
    """
    det = session.get(Detection, detection_id)
    if not det:
        raise HTTPException(status_code=404, detail="Detection not found")

    # Update only provided fields
    if data.plate is not None:
        det.plate = data.plate
    if data.confidence is not None:
        det.confidence = data.confidence
    if data.source is not None:
        det.source = data.source
    if data.user_id is not None:
        det.user_id = data.user_id

    session.add(det)
    session.commit()
    session.refresh(det)

    logger.info(f"Updated detection: ID={det.id}, Plate={det.plate}")

    return {
        "id": det.id,
        "plate": det.plate,
        "confidence": det.confidence,
        "source": det.source,
        "timestamp": det.timestamp,
        "plate_image_url": det.image_path,
        "user_id": det.user_id,
    }


@router.delete("/detections/{detection_id}")
def delete_detection(
    detection_id: int,
    session: Session = Depends(get_session)
):
    """
    Delete a detection record.
    """
    det = session.get(Detection, detection_id)
    if not det:
        raise HTTPException(status_code=404, detail="Detection not found")

    session.delete(det)
    session.commit()

    logger.info(f"Deleted detection: ID={detection_id}")

    return {"message": "Detection deleted successfully", "id": detection_id}
