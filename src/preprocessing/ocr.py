import io
import os
from PIL import Image
import pytesseract

DEFAULT_TESSERACT_CMD = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
if os.path.exists(DEFAULT_TESSERACT_CMD):
    pytesseract.pytesseract.tesseract_cmd = DEFAULT_TESSERACT_CMD


def extract_text_from_image(image_bytes: bytes, lang: str = "mya+eng") -> str:
    """
    Extract text from screenshot image bytes using Tesseract OCR.
    Supports Myanmar ('mya') + English ('eng') by default.
    """
    if not image_bytes:
        return ""

    image = Image.open(io.BytesIO(image_bytes))
    if image.mode not in ("RGB", "L"):
        image = image.convert("RGB")

    text = pytesseract.image_to_string(image, lang=lang)
    return text.strip()


def extract_text_from_file(image_path: str, lang: str = "mya+eng") -> str:
    """
    Extract text from a saved image file path on disk.
    """
    with open(image_path, "rb") as f:
        return extract_text_from_image(f.read(), lang=lang)