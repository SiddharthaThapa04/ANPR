"""
License Plate Validation and Cleaning
English/romanized formats only (Nepal format: B AE 3366, BA 1 PA 1234)
"""
import re
import logging
from typing import Optional, Tuple

logger = logging.getLogger(__name__)

# =============================================================================
# PROVINCE CODES (OLD FORMAT)
# =============================================================================
PROVINCE_CODES = {
    'BA',  # Bagmati Province
    'GA',  # Gandaki Province
    'KO',  # Koshi Province
    'MA',  # Madhesh Province
    'LU',  # Lumbini Province
    'KA',  # Karnali Province
    'SU',  # Sudurpashchim Province
}

# =============================================================================
# NEW FORMAT PROVINCE CODES (SINGLE LETTER)
# =============================================================================
NEW_PROVINCE_CODES = {
    'B': 'Bagmati',
    'G': 'Gandaki',
    'K': 'Koshi',
    'M': 'Madhesh',
    'L': 'Lumbini',
    'S': 'Sudurpashchim',
}

# =============================================================================
# REGEX PATTERNS
# =============================================================================
ENGLISH_PLATE_PATTERNS = [
    # NEW FORMAT: B AE 3366 (single letter province + 2 letter category + 4 digits)
    r'^([A-Z])\s*([A-Z]{2})\s*(\d{4})$',
    # Pattern: BAE3366 (no spaces)
    r'^([A-Z])([A-Z]{2})(\d{4})$',
    # OLD FORMAT: BA 1 PA 1234 (with spaces)
    r'^([A-Z]{2})\s*(\d{1,2})\s*([A-Z]{2,3})\s*(\d{3,4})$',
    # Pattern: BA1PA1234 (no spaces)
    r'^([A-Z]{2})(\d{1,2})([A-Z]{2,3})(\d{3,4})$',
    # Pattern: BA-1-PA-1234 (with dashes)
    r'^([A-Z]{2})-?(\d{1,2})-?([A-Z]{2,3})-?(\d{3,4})$',
    # Pattern: BA 1PA 1234 (mixed spacing)
    r'^([A-Z]{2})\s*(\d{1,2})([A-Z]{2,3})\s*(\d{3,4})$',
]


def clean_plate_text(raw_text: str) -> str:
    """
    Clean and normalize license plate text.

    Args:
        raw_text: Raw OCR output

    Returns:
        Cleaned text with normalized spacing and characters
    """
    if not raw_text:
        return ""

    text = raw_text.strip().upper()

    # Remove invalid characters - keep only: letters, numbers, spaces, hyphens
    text = re.sub(r'[^A-Z0-9\s\-]', '', text)

    # Fix common OCR character confusions in number positions
    confusion_map = {
        'O': '0',  # Letter O -> Zero
        'I': '1',  # Letter I -> One
        'Z': '2',  # Sometimes Z confused with 2
        'S': '5',  # Sometimes S confused with 5
        'B': '8',  # Sometimes B confused with 8
    }

    # Apply replacements only where it makes sense (near digits)
    cleaned_chars = []
    for i, char in enumerate(text):
        is_near_numbers = (
            (i > 0 and text[i-1].isdigit()) or
            (i < len(text) - 1 and text[i+1].isdigit())
        )
        if is_near_numbers and char in confusion_map:
            cleaned_chars.append(confusion_map[char])
        else:
            cleaned_chars.append(char)

    text = ''.join(cleaned_chars)

    # Normalize multiple spaces/hyphens
    text = re.sub(r'\s+', ' ', text)
    text = re.sub(r'-+', '-', text)
    text = text.strip()

    logger.debug(f"Cleaned plate text: '{raw_text}' -> '{text}'")
    return text


def validate_new_format_plate(plate_text: str) -> Tuple[bool, Optional[str]]:
    """
    Validate new format Nepal plates: B AE 3366

    Args:
        plate_text: Cleaned plate text

    Returns:
        Tuple of (is_valid, normalized_text)
    """
    patterns = [
        r'^([A-Z])\s*([A-Z]{2})\s*(\d{4})$',
        r'^([A-Z])([A-Z]{2})(\d{4})$',
    ]

    for pattern in patterns:
        match = re.match(pattern, plate_text.upper())
        if match:
            province, category, number = match.groups()

            # Normalize format
            normalized = f"{province} {category} {number}"
            logger.info(f"Validated new-format plate: '{plate_text}' -> '{normalized}'")
            return True, normalized

    return False, None


def validate_plate_format(plate_text: str) -> Tuple[bool, Optional[str]]:
    """
    Validate license plate format and normalize it.
    Supports both old format (BA 1 PA 1234) and new format (B AE 3366).

    Args:
        plate_text: Cleaned plate text

    Returns:
        Tuple of (is_valid, normalized_text)
    """
    if not plate_text:
        return False, None

    # Try new format first (B AE 3366)
    is_valid, normalized = validate_new_format_plate(plate_text)
    if is_valid:
        return True, normalized

    # Try old format patterns (BA 1 PA 1234)
    for pattern in ENGLISH_PLATE_PATTERNS[2:]:  # Skip new format patterns
        match = re.match(pattern, plate_text.upper())
        if match:
            groups = match.groups()

            if len(groups) == 4:
                province, category, letter_code, number = groups

                # Validate province code
                if province not in PROVINCE_CODES:
                    logger.debug(f"Invalid province code: {province}")
                    continue

                # Validate number length
                if len(number) < 3 or len(number) > 4:
                    logger.debug(f"Invalid number length: {number}")
                    continue

                # Normalize format with single spaces
                normalized = f"{province} {category} {letter_code} {number}"
                logger.info(f"Validated old-format plate: '{plate_text}' -> '{normalized}'")
                return True, normalized

    logger.warning(f"Plate '{plate_text}' doesn't match expected format")
    return False, None


def extract_and_validate_plate(raw_ocr_text: str, strict: bool = False) -> Optional[str]:
    """
    Complete pipeline: clean, validate, and normalize plate text.

    Args:
        raw_ocr_text: Raw OCR output
        strict: If True, return None for invalid formats. If False, return cleaned text.

    Returns:
        Normalized plate text, cleaned text if validation fails (strict=False), or None
    """
    # Step 1: Clean the text
    cleaned = clean_plate_text(raw_ocr_text)

    if not cleaned:
        logger.warning("No text after cleaning")
        return "UNKNOWN"

    # Step 2: Validate and normalize
    is_valid, normalized = validate_plate_format(cleaned)

    if is_valid and normalized:
        return normalized
    elif strict:
        logger.warning(f"Strict mode: rejecting invalid plate '{cleaned}'")
        return None
    else:
        # Return cleaned version even if format doesn't match
        logger.info(f"Returning cleaned text (validation failed): '{cleaned}'")
        return cleaned


def test_plate_validator():
    """Test the plate validator with sample inputs"""

    # New format plates (2020+ embossed plates)
    new_format_cases = [
        "B AE 3366",     # Valid Bagmati new format
        "BAE3366",       # No spaces
        "G AB 1234",     # Gandaki
        "M CD 5678",     # Madhesh
        "L EF 9012",     # Lumbini
    ]

    # Old format plates
    old_format_cases = [
        "BA 1 PA 1234",  # Valid with spaces
        "BA1PA1234",     # Valid without spaces
        "BA-1-PA-1234",  # Valid with dashes
        "GA 2 KHA 5678", # Valid Gandaki
    ]

    print("=" * 60)
    print("Plate Validator Test - New Format (B AE 3366)")
    print("=" * 60)

    for test in new_format_cases:
        cleaned = clean_plate_text(test)
        is_valid, normalized = validate_plate_format(cleaned)
        result = extract_and_validate_plate(test, strict=False)

        print(f"\nInput: '{test}'")
        print(f"  Cleaned: '{cleaned}'")
        print(f"  Valid: {is_valid}")
        print(f"  Normalized: '{normalized}'")
        print(f"  Final: '{result}'")

    print("\n" + "=" * 60)
    print("Plate Validator Test - Old Format (BA 1 PA 1234)")
    print("=" * 60)

    for test in old_format_cases:
        cleaned = clean_plate_text(test)
        is_valid, normalized = validate_plate_format(cleaned)
        result = extract_and_validate_plate(test, strict=False)

        print(f"\nInput: '{test}'")
        print(f"  Cleaned: '{cleaned}'")
        print(f"  Valid: {is_valid}")
        print(f"  Normalized: '{normalized}'")
        print(f"  Final: '{result}'")


if __name__ == "__main__":
    # Run tests when executed directly
    logging.basicConfig(level=logging.DEBUG)
    test_plate_validator()
