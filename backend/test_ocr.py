"""
Test OCR on cropped plate images to debug recognition issues
"""
import os
import cv2
import numpy as np
from pathlib import Path
from paddleocr import PaddleOCR

# Initialize PaddleOCR (v3.3.2 API)
ocr = PaddleOCR(lang='en')

# Find most recent cropped plate
cropped_dir = Path("media/plates/cropped")
if cropped_dir.exists():
    files = sorted(cropped_dir.glob("*.jpg"), key=os.path.getmtime, reverse=True)
    if files:
        test_image = str(files[0])
        print(f"Testing with: {test_image}")

        img = cv2.imread(test_image)
        if img is not None:
            print(f"Image size: {img.shape}")

            # Test 1: Raw image
            print("\n=== RAW IMAGE ===")
            result = ocr.ocr(img)
            if result and result[0]:
                for line in result[0]:
                    print(f"  Text: '{line[1][0]}' Confidence: {line[1][1]:.3f}")
            else:
                print("  No text detected")

            # Test 2: Grayscale
            print("\n=== GRAYSCALE ===")
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            gray_bgr = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
            result = ocr.ocr(gray_bgr)
            if result and result[0]:
                for line in result[0]:
                    print(f"  Text: '{line[1][0]}' Confidence: {line[1][1]:.3f}")

            # Test 3: CLAHE enhanced
            print("\n=== CLAHE ENHANCED ===")
            clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
            enhanced = clahe.apply(gray)
            enhanced_bgr = cv2.cvtColor(enhanced, cv2.COLOR_GRAY2BGR)
            result = ocr.ocr(enhanced_bgr)
            if result and result[0]:
                for line in result[0]:
                    print(f"  Text: '{line[1][0]}' Confidence: {line[1][1]:.3f}")

            # Test 4: Bilateral filter (good for embossed)
            print("\n=== BILATERAL FILTER ===")
            bilateral = cv2.bilateralFilter(gray, 11, 17, 17)
            bilateral_bgr = cv2.cvtColor(bilateral, cv2.COLOR_GRAY2BGR)
            result = ocr.ocr(bilateral_bgr)
            if result and result[0]:
                for line in result[0]:
                    print(f"  Text: '{line[1][0]}' Confidence: {line[1][1]:.3f}")

            # Test 5: Sharpening
            print("\n=== SHARPENED ===")
            kernel = np.array([[-1,-1,-1], [-1,9,-1], [-1,-1,-1]])
            sharpened = cv2.filter2D(gray, -1, kernel)
            sharpened_bgr = cv2.cvtColor(sharpened, cv2.COLOR_GRAY2BGR)
            result = ocr.ocr(sharpened_bgr)
            if result and result[0]:
                for line in result[0]:
                    print(f"  Text: '{line[1][0]}' Confidence: {line[1][1]:.3f}")

            # Test 6: Resize larger
            print("\n=== RESIZED 2X ===")
            h, w = img.shape[:2]
            resized = cv2.resize(img, (w*2, h*2), interpolation=cv2.INTER_CUBIC)
            result = ocr.ocr(resized)
            if result and result[0]:
                for line in result[0]:
                    print(f"  Text: '{line[1][0]}' Confidence: {line[1][1]:.3f}")

            # Test 7: Otsu threshold
            print("\n=== OTSU THRESHOLD ===")
            _, otsu = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            otsu_bgr = cv2.cvtColor(otsu, cv2.COLOR_GRAY2BGR)
            result = ocr.ocr(otsu_bgr)
            if result and result[0]:
                for line in result[0]:
                    print(f"  Text: '{line[1][0]}' Confidence: {line[1][1]:.3f}")

    else:
        print("No cropped images found")
else:
    print("Cropped directory doesn't exist")
