import io
import os
import re
from PIL import Image, ImageOps
import pytesseract

DEFAULT_TESSERACT_CMD = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
if os.path.exists(DEFAULT_TESSERACT_CMD):
    pytesseract.pytesseract.tesseract_cmd = DEFAULT_TESSERACT_CMD

NOISE_PHRASES = {
    "comments",
    "comment",
    "reply",
    "replies",
    "add comment",
    "write a comment",
    "like",
    "likes",
    "share",
    "shares",
    "view more",
    "see more",
    "top fan",
    "author",
}


def _preprocess_image(image: Image.Image) -> Image.Image:
    image = ImageOps.exif_transpose(image)
    gray = image.convert("L")

    width, height = gray.size
    if width < 1000:
        scale = 1000 / max(width, 1)
        new_size = (int(width * scale), int(height * scale))
        gray = gray.resize(new_size, Image.Resampling.LANCZOS)

    gray = ImageOps.autocontrast(gray)
    return gray


def _is_noise_line(line: str) -> bool:
    s = line.strip()
    if not s:
        return True

    low = re.sub(r"\s+", " ", s).lower().strip()

    # 1. Status bar clock at start or whole line (e.g. "9:37 © ros...")
    if re.match(r"^\d{1,2}:\d{2}(\s*(am|pm))?\b", low):
        return True

    # 2. Common social UI labels (e.g. "38 comments", "Add comment...")
    cleaned_ui = re.sub(r"^\d+\s+", "", low)
    cleaned_ui = re.sub(r"[^a-z\s]", "", cleaned_ui).strip()
    if cleaned_ui in NOISE_PHRASES or low.startswith("add comment"):
        return True

    # 3. Count Myanmar and English letters
    my_chars = re.findall(r"[\u1000-\u109F\uAA60-\uAA7F]", s)
    en_chars = re.findall(r"[A-Za-z]", s)
    total_letters = len(my_chars) + len(en_chars)

    if total_letters <= 2:
        return True

    
    if len(my_chars) == 0 and len(en_chars) <= 12 and len(s.split()) <= 8:
        return True

    
    tokens = [t for t in s.split() if re.search(r"[\u1000-\u109F\uAA60-\uAA7FA-Za-z]", t)]
    if len(tokens) >= 3:
        avg_token_len = sum(len(t) for t in tokens) / len(tokens)
        longest_my_word = max((len(w) for w in re.findall(r"[\u1000-\u109F\uAA60-\uAA7F]+", s)), default=0)
        if avg_token_len <= 2.3 and longest_my_word <= 3:
            return True

    return False


def filter_ocr_noise(text: str) -> str:
    """Remove common screenshot status/UI lines and garbled OCR fragments."""
    if not text:
        return ""

    kept_lines = []
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not _is_noise_line(line):
            kept_lines.append(line)

    return "\n".join(kept_lines).strip()


def extract_text_from_image(
    image_bytes: bytes,
    lang: str = "mya+eng",
    psm: int = 6,
    clean_noise: bool = True,
) -> str:
    """
    Extract text from screenshot image bytes using Tesseract OCR
    with basic preprocessing and optional UI/noise line filtering.
    """
    if not image_bytes:
        return ""

    try:
        image = Image.open(io.BytesIO(image_bytes))
        processed = _preprocess_image(image)
        config = f"--psm {psm}"
        text = pytesseract.image_to_string(processed, lang=lang, config=config)
    except Exception as err:
        print(f"OCR extraction error: {err}")
        return ""

    if clean_noise:
        return filter_ocr_noise(text)

    lines = [line.strip() for line in text.splitlines() if line.strip()]
    return "\n".join(lines).strip()


def extract_text_from_file(
    image_path: str,
    lang: str = "mya+eng",
    psm: int = 6,
    clean_noise: bool = True,
) -> str:
    """
    Extract text from a saved image file path on disk.
    """
    if not image_path or not os.path.exists(image_path):
        return ""

    with open(image_path, "rb") as f:
        return extract_text_from_image(
            f.read(),
            lang=lang,
            psm=psm,
            clean_noise=clean_noise,
        )