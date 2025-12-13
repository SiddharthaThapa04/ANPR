"""
License Plate Detection using YOLO + PaddleOCR
English plates only (Nepal format: B AE 3366, BA 1 PA 1234)
"""
import os
import re
import logging
from pathlib import Path
from typing import List, Dict, Optional
import cv2
import numpy as np
from ultralytics import YOLO
from paddleocr import PaddleOCR

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Import configuration
try:
    from config import settings
    CONFIG_AVAILABLE = True
except ImportError:
    logger.warning("Config module not found, using defaults")
    CONFIG_AVAILABLE = False
    settings = None

# Global model instances (loaded once)
_yolo_model = None
_ocr_reader = None  # PaddleOCR

# Model path
MODEL_PATH = Path(__file__).parent / "nepalibest.pt"


def get_yolo_model() -> YOLO:
    """Get or load YOLO model (singleton pattern)"""
    global _yolo_model
    if _yolo_model is None:
        logger.info(f"Loading YOLO model from {MODEL_PATH}")
        if not MODEL_PATH.exists():
            raise FileNotFoundError(f"Model file not found: {MODEL_PATH}")
        _yolo_model = YOLO(str(MODEL_PATH))
        logger.info("YOLO model loaded successfully")
    return _yolo_model


def get_paddleocr():
    """Get or initialize PaddleOCR reader """
    global _ocr_reader
    if _ocr_reader is None:
        logger.info("Initializing PaddleOCR ...")
        _ocr_reader = PaddleOCR(lang='en')
        logger.info("PaddleOCR initialized successfully")
    return _ocr_reader


# Nepal province codes (first letter/letters)
NEPAL_PROVINCE_CODES = {'B', 'BA', 'G', 'GA', 'J', 'JA', 'K', 'KO', 'L', 'LU', 'M', 'ME', 'N', 'NA', 'P', 'PR', 'S', 'SE'}

# Common OCR character corrections
LETTER_TO_DIGIT = {'O': '0', 'I': '1', 'L': '1', 'Z': '2', 'S': '5', 'B': '8', 'G': '6', 'Q': '0'}
DIGIT_TO_LETTER = {'0': 'O', '1': 'I', '2': 'Z', '5': 'S', '8': 'B', '6': 'G'}


def correct_ocr_chars(text: str, expect_letters: bool) -> str:
    """Fix common OCR misreads based on expected character type."""
    result = []
    for char in text:
        if expect_letters and char.isdigit():
            result.append(DIGIT_TO_LETTER.get(char, char))
        elif not expect_letters and char.isalpha():
            result.append(LETTER_TO_DIGIT.get(char.upper(), char))
        else:
            result.append(char)
    return ''.join(result)


def preprocess_plate_image(image: np.ndarray) -> List[np.ndarray]:
    """
    Apply multiple preprocessing techniques to enhance plate readability.
    Returns list of preprocessed images to try OCR on.
    """
    preprocessed = []

    # Resize if too small (minimum 100px height for better OCR)
    h, w = image.shape[:2]
    if h < 100:
        scale = 100 / h
        image = cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)

    # Convert to grayscale
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image.copy()

    # 1. Original grayscale
    preprocessed.append(gray)

    # 2. Denoised
    denoised = cv2.fastNlMeansDenoising(gray, h=10)
    preprocessed.append(denoised)

    # 3. CLAHE (Contrast Limited Adaptive Histogram Equalization)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(denoised)
    preprocessed.append(enhanced)

    # 4. Adaptive threshold (for white plates with dark text)
    thresh_adaptive = cv2.adaptiveThreshold(
        enhanced, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2
    )
    preprocessed.append(thresh_adaptive)

    # 5. Otsu threshold
    _, thresh_otsu = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    preprocessed.append(thresh_otsu)

    # 6. Inverted (for dark plates with light text)
    inverted = cv2.bitwise_not(thresh_adaptive)
    preprocessed.append(inverted)

    # 7. Morphological cleanup
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    morphed = cv2.morphologyEx(thresh_adaptive, cv2.MORPH_CLOSE, kernel)
    preprocessed.append(morphed)

    return preprocessed


def extract_texts_from_result(result, min_confidence: float = 0.3) -> List[str]:
    """Extract text strings from PaddleOCR result format."""
    texts = []
    if result and result[0]:
        for line in result[0]:
            if line[1] and line[1][1] > min_confidence:
                texts.append(line[1][0])
    return texts


def extract_nepal_plate(text: str) -> Optional[str]:
    """
    Extract and format Nepal license plate from OCR text using regex.

    Nepal formats:
    - New: [Province] [District Code] [4 digits] -> "B AE 3366"
    - Old: [Zone] [Lot] [District] [4 digits] -> "BA 1 PA 1234"
    """
    # Clean text: remove special chars, normalize spaces
    text = re.sub(r'[^A-Z0-9\s]', '', text.upper())
    text = ' '.join(text.split())

    logger.info(f"Cleaned text for regex: '{text}'")

    # Pattern 1: New format - Single letter province + 2 letter district + 4 digits
    # Examples: B AE 3366, G KA 1234
    new_pattern = r'\b([A-Z])\s*([A-Z]{2})\s*(\d{4})\b'
    match = re.search(new_pattern, text)
    if match:
        province, district, number = match.groups()
        result = f"{province} {district} {number}"
        logger.info(f"Matched new format: {result}")
        return result

    # Pattern 2: Old format - 2 letters + 1-2 digits + 2-3 letters + 3-4 digits
    # Examples: BA 1 PA 1234, NA 2 KA 567
    old_pattern = r'\b([A-Z]{2})\s*(\d{1,2})\s*([A-Z]{2,3})\s*(\d{3,4})\b'
    match = re.search(old_pattern, text)
    if match:
        zone, lot, district, number = match.groups()
        result = f"{zone} {lot} {district} {number}"
        logger.info(f"Matched old format: {result}")
        return result

    # Pattern 3: Just province code + 4 digits (no district visible)
    # Examples: B 3366
    simple_pattern = r'\b([A-Z]{1,2})\s*(\d{4})\b'
    match = re.search(simple_pattern, text)
    if match:
        prefix, number = match.groups()
        result = f"{prefix} {number}"
        logger.info(f"Matched simple format: {result}")
        return result

    # Pattern 4: Any sequence of letters followed by numbers
    # Fallback for partial reads
    fallback_pattern = r'\b([A-Z]{1,3})\s*(\d{1,2})?\s*([A-Z]{0,3})?\s*(\d{2,4})\b'
    match = re.search(fallback_pattern, text)
    if match:
        groups = [g for g in match.groups() if g]
        result = ' '.join(groups)
        logger.info(f"Matched fallback format: {result}")
        return result

    return None


def ocr_with_paddleocr(image: np.ndarray) -> Optional[str]:
    """
    Perform English OCR using PaddleOCR v3.3.2 with advanced preprocessing.
    Uses the new predict() API and result format.
    """
    try:
        reader = get_paddleocr()
        all_raw_texts = []

        # Ensure image is BGR (3 channels)
        if len(image.shape) == 2:
            image = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)

        # Resize if too small for better OCR
        h, w = image.shape[:2]
        if h < 100:
            scale = 100 / h
            image = cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)

        # Run OCR with new v3.3.2 predict API
        result = reader.predict(image)

        if result and len(result) > 0:
            # New format: result[0]['rec_texts'] and result[0]['rec_scores']
            res = result[0]
            if 'rec_texts' in res:
                texts = res['rec_texts']
                scores = res.get('rec_scores', [1.0] * len(texts))

                for text, score in zip(texts, scores):
                    if score > 0.3:  # Minimum confidence threshold
                        # Skip province name like "BAGMATI"
                        if text.upper() not in ['BAGMATI', 'GANDAKI', 'LUMBINI', 'KARNALI', 'SUDURPASHCHIM', 'PROVINCE', 'PRADESH']:
                            all_raw_texts.append(text)
                            logger.info(f"OCR detected: '{text}' (conf: {score:.3f})")

        if not all_raw_texts:
            logger.info("PaddleOCR: No plate text detected")
            return None

        # Combine all detected texts
        combined = ' '.join(all_raw_texts).upper()
        logger.info(f"PaddleOCR raw combined: '{combined}'")

        # Try to extract Nepal plate format
        plate_text = extract_nepal_plate(combined)

        if plate_text:
            logger.info(f"Extracted plate: '{plate_text}'")
            return plate_text

        # If no pattern matched, return cleaned combined text
        cleaned = re.sub(r'[^A-Z0-9\s]', '', combined)
        cleaned = ' '.join(cleaned.split())

        if len(cleaned) >= 4:
            logger.info(f"Returning cleaned text: '{cleaned}'")
            return cleaned

        return None

    except Exception as e:
        logger.error(f"PaddleOCR failed: {e}")
        import traceback
        logger.error(traceback.format_exc())
        return None


def extract_text_from_bbox(image_path: str, bbox: list, validate: bool = True) -> Optional[str]:
    """
    Extract text from detected plate bounding box using PaddleOCR.
    """
    try:
        img = cv2.imread(image_path)
        if img is None:
            logger.error(f"Failed to read image: {image_path}")
            return None

        # Crop with padding
        x1, y1, x2, y2 = map(int, bbox)
        h, w = img.shape[:2]
        pad = 10
        x1, y1 = max(0, x1 - pad), max(0, y1 - pad)
        x2, y2 = min(w, x2 + pad), min(h, y2 + pad)
        cropped = img[y1:y2, x1:x2]

        if cropped.size == 0:
            return None

        # Run PaddleOCR
        plate_text = ocr_with_paddleocr(cropped)

        if plate_text:
            logger.info(f"FINAL: '{plate_text}'")
        return plate_text

    except Exception as e:
        logger.error(f"OCR extraction failed: {e}")
        return None


def detect_plates(
    image_path: str,
    confidence_threshold: Optional[float] = None,
    enable_ocr: bool = True,
    save_visualization: Optional[bool] = None
) -> List[Dict]:
    """
    Detect license plates in an image using YOLO model.
    """
    try:
        # Import visualizer
        try:
            from ml.visualizer import draw_bounding_boxes
            visualizer_available = True
        except ImportError:
            visualizer_available = False

        min_confidence = confidence_threshold or (
            settings.CONFIDENCE_THRESHOLD if CONFIG_AVAILABLE else 0.25
        )
        min_ocr_confidence = settings.MIN_CONFIDENCE_FOR_OCR if CONFIG_AVAILABLE else 0.3

        if not os.path.exists(image_path):
            logger.error(f"Image not found: {image_path}")
            return []

        model = get_yolo_model()
        results = model(image_path, verbose=False)

        if not results:
            return []

        detected_plates = []

        for result in results:
            if result.boxes is None:
                continue

            for box in result.boxes:
                confidence = float(box.conf[0])

                if confidence < min_confidence:
                    continue

                bbox = box.xyxy[0].tolist()
                plate_text = None

                if enable_ocr and confidence >= min_ocr_confidence:
                    plate_text = extract_text_from_bbox(image_path, bbox)

                if not plate_text:
                    plate_text = "UNKNOWN"

                # Save cropped plate
                cropped_path = None
                try:
                    img = cv2.imread(image_path)
                    if img is not None:
                        x1, y1, x2, y2 = map(int, bbox)
                        cropped = img[y1:y2, x1:x2]
                        if cropped.size > 0:
                            from uuid import uuid4
                            crop_dir = Path(image_path).parent / "cropped"
                            crop_dir.mkdir(exist_ok=True)
                            crop_path = crop_dir / f"crop_{uuid4().hex}.jpg"
                            cv2.imwrite(str(crop_path), cropped)
                            cropped_path = str(crop_path)
                except Exception as e:
                    logger.warning(f"Failed to save crop: {e}")

                detected_plates.append({
                    'plate': plate_text,
                    'confidence': confidence,
                    'bbox': bbox,
                    'cropped_plate_path': cropped_path
                })

        detected_plates.sort(key=lambda x: x['confidence'], reverse=True)

        # Create visualization
        should_visualize = save_visualization if save_visualization is not None else (
            settings.SAVE_ANNOTATED_IMAGES if CONFIG_AVAILABLE else False
        )

        if should_visualize and detected_plates and visualizer_available:
            annotated_path = draw_bounding_boxes(
                image_path,
                detected_plates,
                color=settings.BBOX_COLOR if CONFIG_AVAILABLE else (0, 255, 0),
                thickness=settings.BBOX_THICKNESS if CONFIG_AVAILABLE else 2
            )
            if annotated_path:
                for det in detected_plates:
                    det['annotated_image'] = annotated_path

        return detected_plates

    except Exception as e:
        logger.error(f"Detection failed: {e}")
        return []


def normalize_bbox(bbox: list, image_shape: tuple) -> list:
    """Convert absolute bbox coordinates to normalized 0-1 range."""
    h, w = image_shape[:2]
    x1, y1, x2, y2 = bbox
    return [x1/w, y1/h, x2/w, y2/h]


def extract_text_from_array(image: np.ndarray, bbox: list) -> Optional[str]:
    """Extract text from bbox region of an in-memory image (no disk I/O)."""
    try:
        x1, y1, x2, y2 = map(int, bbox)
        h, w = image.shape[:2]
        pad = 10
        x1, y1 = max(0, x1 - pad), max(0, y1 - pad)
        x2, y2 = min(w, x2 + pad), min(h, y2 + pad)
        cropped = image[y1:y2, x1:x2]

        if cropped.size == 0:
            return None

        return ocr_with_paddleocr(cropped)

    except Exception as e:
        logger.error(f"Array OCR failed: {e}")
        return None


def detect_plates_from_array(
    image: np.ndarray,
    confidence_threshold: Optional[float] = None,
    enable_ocr: bool = True
) -> List[Dict]:
    """
    Detect license plates from a numpy array (for real-time WebSocket processing).
    Does NOT save images to disk - returns in-memory results only.
    """
    try:
        if image is None or image.size == 0:
            return []

        min_confidence = confidence_threshold or (
            settings.CONFIDENCE_THRESHOLD if CONFIG_AVAILABLE else 0.25
        )
        min_ocr_confidence = settings.MIN_CONFIDENCE_FOR_OCR if CONFIG_AVAILABLE else 0.3

        model = get_yolo_model()

        # YOLO can accept numpy arrays directly
        results = model(image, verbose=False)

        if not results:
            return []

        detected_plates = []

        for result in results:
            if result.boxes is None:
                continue

            for box in result.boxes:
                confidence = float(box.conf[0])

                if confidence < min_confidence:
                    continue

                bbox = box.xyxy[0].tolist()
                plate_text = None

                # Extract text from bbox region
                if enable_ocr and confidence >= min_ocr_confidence:
                    plate_text = extract_text_from_array(image, bbox)

                if not plate_text:
                    plate_text = "UNKNOWN"

                detected_plates.append({
                    'plate': plate_text,
                    'confidence': confidence,
                    'bbox': bbox,  # [x1, y1, x2, y2] absolute coordinates
                    'bbox_normalized': normalize_bbox(bbox, image.shape)  # 0-1 range for frontend
                })

        detected_plates.sort(key=lambda x: x['confidence'], reverse=True)
        return detected_plates

    except Exception as e:
        logger.error(f"Array detection failed: {e}")
        return []


def preload_model():
    """Preload YOLO model at startup."""
    try:
        logger.info("Preloading YOLO model...")
        get_yolo_model()
        logger.info("YOLO model preloaded")
    except Exception as e:
        logger.error(f"Failed to preload: {e}")
        raise
