"""
Bounding Box Visualization for License Plate Detection
Draws bounding boxes and labels on images
"""
import os
import cv2
import logging
from pathlib import Path
from typing import List, Dict, Optional, Tuple

logger = logging.getLogger(__name__)


def draw_bounding_boxes(
    image_path: str,
    detections: List[Dict],
    output_path: Optional[str] = None,
    color: Tuple[int, int, int] = (0, 255, 0),
    thickness: int = 2,
    show_labels: bool = True,
    show_confidence: bool = True
) -> Optional[str]:
    """
    Draw bounding boxes on image with detection information

    Args:
        image_path: Path to original image
        detections: List of detections with 'bbox', 'plate', 'confidence'
        output_path: Where to save annotated image (auto-generated if None)
        color: BGR color tuple for boxes (default: green)
        thickness: Line thickness in pixels
        show_labels: Whether to show plate text on boxes
        show_confidence: Whether to show confidence scores

    Returns:
        Path to saved annotated image, or None if failed
    """
    try:
        # Read image
        img = cv2.imread(image_path)
        if img is None:
            logger.error(f"Failed to read image: {image_path}")
            return None

        if not detections:
            logger.warning("No detections to visualize")
            return None

        # Draw each detection
        for idx, det in enumerate(detections):
            bbox = det.get('bbox')
            plate = det.get('plate', 'UNKNOWN')
            confidence = det.get('confidence', 0.0)

            if not bbox or len(bbox) != 4:
                logger.warning(f"Invalid bbox for detection {idx}: {bbox}")
                continue

            # Extract coordinates
            x1, y1, x2, y2 = map(int, bbox)

            # Ensure coordinates are within image bounds
            h, w = img.shape[:2]
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(w, x2), min(h, y2)

            # Draw rectangle
            cv2.rectangle(img, (x1, y1), (x2, y2), color, thickness)

            # Prepare label
            if show_labels or show_confidence:
                label_parts = []

                if show_labels and plate and plate not in ["UNKNOWN", "NO_PLATE_DETECTED"]:
                    label_parts.append(plate)

                if show_confidence:
                    label_parts.append(f"{confidence:.1%}")

                label = " | ".join(label_parts) if label_parts else f"Det {idx + 1}"

                # Calculate label size and position
                font = cv2.FONT_HERSHEY_SIMPLEX
                font_scale = 0.6
                font_thickness = 2

                (label_width, label_height), baseline = cv2.getTextSize(
                    label, font, font_scale, font_thickness
                )

                # Position label above box if space available, otherwise below
                if y1 - label_height - 10 > 0:
                    label_y = y1 - 5
                    bg_y1 = y1 - label_height - baseline - 5
                    bg_y2 = y1
                else:
                    label_y = y2 + label_height + 5
                    bg_y1 = y2
                    bg_y2 = y2 + label_height + baseline + 5

                # Draw label background rectangle
                cv2.rectangle(
                    img,
                    (x1, bg_y1),
                    (x1 + label_width + 10, bg_y2),
                    color,
                    -1  # Filled rectangle
                )

                # Draw label text
                cv2.putText(
                    img,
                    label,
                    (x1 + 5, label_y),
                    font,
                    font_scale,
                    (0, 0, 0),  # Black text
                    font_thickness,
                    cv2.LINE_AA
                )

        # Generate output path if not provided
        if output_path is None:
            from config import settings
            os.makedirs(settings.ANNOTATED_IMAGE_DIR, exist_ok=True)

            base_name = Path(image_path).stem
            ext = Path(image_path).suffix
            output_path = os.path.join(
                settings.ANNOTATED_IMAGE_DIR,
                f"{base_name}_annotated{ext}"
            )
        else:
            # Ensure directory exists
            output_dir = os.path.dirname(output_path)
            if output_dir:
                os.makedirs(output_dir, exist_ok=True)

        # Save annotated image
        success = cv2.imwrite(output_path, img)
        if success:
            logger.info(f"Saved annotated image to: {output_path}")
            return output_path
        else:
            logger.error(f"Failed to save annotated image to: {output_path}")
            return None

    except Exception as e:
        logger.error(f"Failed to draw bounding boxes: {e}", exc_info=True)
        return None


def create_side_by_side_comparison(
    original_path: str,
    annotated_path: str,
    output_path: Optional[str] = None
) -> Optional[str]:
    """
    Create side-by-side comparison of original and annotated images

    Args:
        original_path: Path to original image
        annotated_path: Path to annotated image
        output_path: Where to save comparison (auto-generated if None)

    Returns:
        Path to comparison image or None if failed
    """
    try:
        # Read both images
        img1 = cv2.imread(original_path)
        img2 = cv2.imread(annotated_path)

        if img1 is None or img2 is None:
            logger.error("Failed to read images for comparison")
            return None

        # Resize to same height if needed
        h1, w1 = img1.shape[:2]
        h2, w2 = img2.shape[:2]

        target_height = max(h1, h2)
        if h1 != target_height:
            ratio = target_height / h1
            img1 = cv2.resize(img1, (int(w1 * ratio), target_height))

        if h2 != target_height:
            ratio = target_height / h2
            img2 = cv2.resize(img2, (int(w2 * ratio), target_height))

        # Add labels
        font = cv2.FONT_HERSHEY_SIMPLEX
        cv2.putText(img1, "Original", (10, 30), font, 1, (255, 255, 255), 2, cv2.LINE_AA)
        cv2.putText(img2, "Detected", (10, 30), font, 1, (255, 255, 255), 2, cv2.LINE_AA)

        # Concatenate horizontally
        comparison = cv2.hconcat([img1, img2])

        # Generate output path if needed
        if output_path is None:
            from config import settings
            os.makedirs(settings.ANNOTATED_IMAGE_DIR, exist_ok=True)

            base_name = Path(original_path).stem
            ext = Path(original_path).suffix
            output_path = os.path.join(
                settings.ANNOTATED_IMAGE_DIR,
                f"{base_name}_comparison{ext}"
            )

        # Save
        success = cv2.imwrite(output_path, comparison)
        if success:
            logger.info(f"Saved comparison image to: {output_path}")
            return output_path
        else:
            logger.error(f"Failed to save comparison to: {output_path}")
            return None

    except Exception as e:
        logger.error(f"Failed to create comparison: {e}", exc_info=True)
        return None


def add_detection_summary(
    image_path: str,
    detections: List[Dict],
    output_path: Optional[str] = None
) -> Optional[str]:
    """
    Add a summary panel to the image showing all detections

    Args:
        image_path: Path to image (can be original or annotated)
        detections: List of detections
        output_path: Where to save (auto-generated if None)

    Returns:
        Path to image with summary or None if failed
    """
    try:
        img = cv2.imread(image_path)
        if img is None:
            logger.error(f"Failed to read image: {image_path}")
            return None

        h, w = img.shape[:2]

        # Create summary panel (white background)
        panel_height = min(200, h // 3)
        panel = 255 * np.ones((panel_height, w, 3), dtype=np.uint8)

        # Add title
        font = cv2.FONT_HERSHEY_SIMPLEX
        title = f"Detections: {len(detections)}"
        cv2.putText(panel, title, (10, 30), font, 0.8, (0, 0, 0), 2, cv2.LINE_AA)

        # Add detection details
        y_offset = 60
        for idx, det in enumerate(detections[:5]):  # Limit to 5
            plate = det.get('plate', 'UNKNOWN')
            conf = det.get('confidence', 0.0)
            text = f"{idx + 1}. {plate} ({conf:.1%})"
            cv2.putText(panel, text, (10, y_offset), font, 0.6, (0, 0, 0), 1, cv2.LINE_AA)
            y_offset += 25

        if len(detections) > 5:
            cv2.putText(panel, f"... and {len(detections) - 5} more", (10, y_offset),
                       font, 0.5, (128, 128, 128), 1, cv2.LINE_AA)

        # Concatenate vertically
        result = cv2.vconcat([img, panel])

        # Save
        if output_path is None:
            from config import settings
            base_name = Path(image_path).stem
            ext = Path(image_path).suffix
            output_path = os.path.join(
                settings.ANNOTATED_IMAGE_DIR,
                f"{base_name}_summary{ext}"
            )

        success = cv2.imwrite(output_path, result)
        if success:
            logger.info(f"Saved summary image to: {output_path}")
            return output_path
        else:
            return None

    except Exception as e:
        logger.error(f"Failed to add summary: {e}", exc_info=True)
        return None


# For compatibility with numpy import
try:
    import numpy as np
except ImportError:
    logger.warning("NumPy not imported, some visualization features may not work")
    np = None
