#!/usr/bin/env python3
"""
Standalone Test Script for YOLO License Plate Detection
Tests model loading, inference, OCR, validation, and timing

Usage:
    python test_model.py                          # Interactive mode
    python test_model.py path/to/image.jpg        # Test single image
    python test_model.py path/to/folder/          # Test all images in folder
    python test_model.py --benchmark              # Run benchmark tests
    python test_model.py --all-tests              # Run all unit tests
"""

import os
import sys
import time
import argparse
from pathlib import Path
from typing import List, Dict

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent))

try:
    from ml.inference import detect_plates, get_yolo_model, get_ocr_reader
    from ml.visualizer import draw_bounding_boxes
    from ml.plate_validator import validate_plate_format, clean_plate_text
    from config import settings
    import cv2
    import numpy as np
except ImportError as e:
    print(f"Error importing modules: {e}")
    print("Make sure you're in the backend directory and dependencies are installed")
    sys.exit(1)


def print_header(title):
    """Print a formatted section header"""
    print("\n" + "=" * 70)
    print(f" {title}")
    print("=" * 70)


def test_model_loading():
    """Test 1: Model Loading"""
    print_header("TEST 1: YOLO Model Loading")

    try:
        start_time = time.time()
        model = get_yolo_model()
        load_time = time.time() - start_time

        print(f"✓ SUCCESS: YOLO model loaded in {load_time:.2f} seconds")
        print(f"  Model type: {type(model).__name__}")
        print(f"  Model file: {model.ckpt_path if hasattr(model, 'ckpt_path') else 'Unknown'}")
        return True
    except Exception as e:
        print(f"✗ FAILED: Could not load model")
        print(f"  Error: {e}")
        return False


def test_ocr_loading():
    """Test 2: OCR Reader Loading"""
    print_header("TEST 2: OCR Reader Loading")

    try:
        start_time = time.time()
        reader = get_ocr_reader()
        load_time = time.time() - start_time

        print(f"✓ SUCCESS: OCR reader loaded in {load_time:.2f} seconds")
        print(f"  Languages: {reader.lang_list if hasattr(reader, 'lang_list') else 'Unknown'}")
        print(f"  GPU enabled: {reader.gpu if hasattr(reader, 'gpu') else 'Unknown'}")
        return True
    except Exception as e:
        print(f"✗ FAILED: Could not load OCR reader")
        print(f"  Error: {e}")
        return False


def test_configuration():
    """Test 3: Configuration Loading"""
    print_header("TEST 3: Configuration")

    try:
        settings.summary()
        return True
    except Exception as e:
        print(f"✗ FAILED: Configuration error")
        print(f"  Error: {e}")
        return False


def test_plate_validation():
    """Test 4: Plate Validation"""
    print_header("TEST 4: Plate Validation")

    test_cases = [
        ("BA 1 PA 1234", True, "Valid with spaces"),
        ("BA1PA1234", True, "Valid without spaces"),
        ("BA-1-PA-1234", True, "Valid with dashes"),
        ("GA 2 KHA 5678", True, "Valid Gandaki"),
        ("XX 1 PA 1234", False, "Invalid province"),
        ("BAl PA l234", False, "With OCR errors"),
    ]

    passed = 0
    failed = 0

    for test_input, expected_valid, description in test_cases:
        cleaned = clean_plate_text(test_input)
        is_valid, normalized = validate_plate_format(cleaned)

        status = "✓" if is_valid == expected_valid else "✗"
        if is_valid == expected_valid:
            passed += 1
        else:
            failed += 1

        print(f"\n{status} {description}")
        print(f"   Input: '{test_input}'")
        print(f"   Cleaned: '{cleaned}'")
        print(f"   Valid: {is_valid} (expected: {expected_valid})")
        if normalized:
            print(f"   Normalized: '{normalized}'")

    print(f"\n{'='*70}")
    print(f"Results: {passed} passed, {failed} failed")
    return failed == 0


def test_single_image(image_path: str, save_viz: bool = True):
    """Test 5: Single Image Inference"""
    print_header(f"TEST 5: Single Image Inference")
    print(f"Image: {image_path}")

    if not os.path.exists(image_path):
        print(f"✗ FAILED: Image not found: {image_path}")
        return False

    try:
        # Test with different confidence thresholds
        thresholds = [0.1, 0.3, 0.5, 0.7]

        for threshold in thresholds:
            print(f"\n{'─'*70}")
            print(f"Confidence Threshold: {threshold}")
            print(f"{'─'*70}")

            start_time = time.time()
            detections = detect_plates(
                image_path,
                confidence_threshold=threshold,
                save_visualization=save_viz
            )
            inference_time = time.time() - start_time

            print(f"⏱  Inference time: {inference_time:.3f} seconds")
            print(f"📊 Detections found: {len(detections)}")

            if detections:
                for idx, det in enumerate(detections):
                    print(f"\n  Detection {idx + 1}:")
                    print(f"    Plate: {det['plate']}")
                    print(f"    Confidence: {det['confidence']:.2%}")
                    print(f"    BBox: [{det['bbox'][0]:.0f}, {det['bbox'][1]:.0f}, {det['bbox'][2]:.0f}, {det['bbox'][3]:.0f}]")

                    # Validate format
                    is_valid, normalized = validate_plate_format(det['plate'])
                    if is_valid:
                        print(f"    Format: ✓ VALID ({normalized})")
                    else:
                        print(f"    Format: ✗ INVALID or UNKNOWN")

                    if 'annotated_image' in det:
                        print(f"    Annotated: {det['annotated_image']}")
            else:
                print("  ⚠ No detections above threshold")

        print(f"\n{'='*70}")
        print(f"✓ SUCCESS: Image inference completed")
        return True

    except Exception as e:
        print(f"\n✗ FAILED: Inference error")
        print(f"  Error: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_folder(folder_path: str, limit: int = 10):
    """Test 6: Batch Processing"""
    print_header(f"TEST 6: Batch Processing (limit: {limit})")
    print(f"Folder: {folder_path}")

    if not os.path.isdir(folder_path):
        print(f"✗ FAILED: Folder not found: {folder_path}")
        return False

    # Find all image files
    image_extensions = {'.jpg', '.jpeg', '.png', '.bmp', '.webp'}
    image_files = [
        f for f in Path(folder_path).rglob('*')
        if f.suffix.lower() in image_extensions
    ]

    if not image_files:
        print(f"⚠ WARNING: No images found in {folder_path}")
        return False

    print(f"Found {len(image_files)} images, processing first {min(limit, len(image_files))}...")

    results = []
    total_time = 0
    total_detections = 0

    for img_path in image_files[:limit]:
        print(f"\n{'─'*70}")
        print(f"Processing: {img_path.name}")

        start_time = time.time()
        detections = detect_plates(str(img_path), confidence_threshold=0.3)
        elapsed = time.time() - start_time
        total_time += elapsed
        total_detections += len(detections)

        print(f"  ⏱  Time: {elapsed:.3f}s | 📊 Detections: {len(detections)}")

        if detections:
            for det in detections[:3]:  # Show first 3
                print(f"    • {det['plate']} ({det['confidence']:.1%})")

        results.append({
            'file': img_path.name,
            'detections': len(detections),
            'time': elapsed
        })

    # Summary
    print(f"\n{'='*70}")
    print("SUMMARY")
    print(f"{'='*70}")
    print(f"Total images processed: {len(results)}")
    print(f"Total time: {total_time:.2f}s")
    print(f"Average time per image: {total_time/len(results):.3f}s")
    print(f"Total detections: {total_detections}")
    print(f"Average detections per image: {total_detections/len(results):.2f}")

    return True


def run_benchmark():
    """Benchmark: Performance Testing"""
    print_header("BENCHMARK: Performance Testing")

    try:
        import numpy as np

        # Create dummy test images of various sizes
        sizes = [(640, 480), (1280, 720), (1920, 1080)]
        iterations = 5

        for size in sizes:
            w, h = size
            print(f"\n{'─'*70}")
            print(f"Testing {w}x{h} resolution ({iterations} iterations)")
            print(f"{'─'*70}")

            # Create test image
            test_img = np.zeros((h, w, 3), dtype=np.uint8)
            test_path = f"benchmark_test_{w}x{h}.jpg"
            cv2.imwrite(test_path, test_img)

            try:
                times = []

                for i in range(iterations):
                    start = time.time()
                    detect_plates(test_path, enable_ocr=False)
                    elapsed = time.time() - start
                    times.append(elapsed)
                    print(f"  Iteration {i+1}: {elapsed:.3f}s")

                mean_time = sum(times) / len(times)
                print(f"\n  Results:")
                print(f"    Mean: {mean_time:.3f}s")
                print(f"    Min:  {min(times):.3f}s")
                print(f"    Max:  {max(times):.3f}s")
                print(f"    FPS:  {1/mean_time:.2f}")

            finally:
                if os.path.exists(test_path):
                    os.remove(test_path)

        return True

    except Exception as e:
        print(f"✗ FAILED: Benchmark error")
        print(f"  Error: {e}")
        return False


def interactive_mode():
    """Interactive testing mode"""
    print_header("INTERACTIVE MODE")
    print("Enter image path or command:")
    print("  - Image path to test detection")
    print("  - 'config' to show configuration")
    print("  - 'bench' to run benchmark")
    print("  - 'q' or 'quit' to exit")

    while True:
        try:
            user_input = input("\n> ").strip()

            if user_input.lower() in ['q', 'quit', 'exit']:
                print("Goodbye!")
                break

            if not user_input:
                continue

            if user_input.lower() == 'config':
                settings.summary()
                continue

            if user_input.lower() == 'bench':
                run_benchmark()
                continue

            # Assume it's a path
            if os.path.isfile(user_input):
                test_single_image(user_input, save_viz=True)
            elif os.path.isdir(user_input):
                test_folder(user_input)
            else:
                print(f"✗ File or folder not found: {user_input}")

        except KeyboardInterrupt:
            print("\n\nInterrupted. Goodbye!")
            break
        except Exception as e:
            print(f"✗ Error: {e}")


def main():
    """Main test runner"""
    parser = argparse.ArgumentParser(
        description="Test YOLO License Plate Detection System",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python test_model.py                      # Interactive mode
  python test_model.py image.jpg            # Test single image
  python test_model.py images/              # Test folder
  python test_model.py --all-tests          # Run all unit tests
  python test_model.py --benchmark          # Performance benchmark
        """
    )
    parser.add_argument('path', nargs='?', help='Image file or folder path')
    parser.add_argument('--benchmark', action='store_true', help='Run performance benchmark')
    parser.add_argument('--all-tests', action='store_true', help='Run all unit tests')
    parser.add_argument('--no-viz', action='store_true', help='Skip visualization')
    parser.add_argument('--limit', type=int, default=10, help='Limit number of images in batch mode')

    args = parser.parse_args()

    print("=" * 70)
    print("   YOLO LICENSE PLATE DETECTION - TEST SUITE")
    print("=" * 70)

    # Run all unit tests
    if args.all_tests:
        all_passed = True
        all_passed &= test_configuration()
        all_passed &= test_model_loading()
        all_passed &= test_ocr_loading()
        all_passed &= test_plate_validation()

        print_header("OVERALL RESULT")
        if all_passed:
            print("✓ All tests PASSED")
            return 0
        else:
            print("✗ Some tests FAILED")
            return 1

    # Run benchmark
    if args.benchmark:
        success = run_benchmark()
        return 0 if success else 1

    # Test specific path
    if args.path:
        if os.path.isfile(args.path):
            success = test_single_image(args.path, save_viz=not args.no_viz)
            return 0 if success else 1
        elif os.path.isdir(args.path):
            success = test_folder(args.path, limit=args.limit)
            return 0 if success else 1
        else:
            print(f"✗ Path not found: {args.path}")
            return 1
    else:
        # Interactive mode
        interactive_mode()
        return 0


if __name__ == "__main__":
    sys.exit(main())
