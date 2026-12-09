import re


def detect_language(text: str) -> str:
    """Detect dominant language ('myanmar' or 'english') based on character counts."""
    if not isinstance(text, str) or not text.strip():
        return "english"

    myanmar_count = len(re.findall(r"[\u1000-\u109F\uAA60-\uAA7F]", text))
    english_count = len(re.findall(r"[A-Za-z]", text))

    if myanmar_count >= english_count and myanmar_count > 0:
        return "myanmar"
    return "english"


def clean_text_value(text: str, language: str | None = None) -> str:
    """
    Clean text identically to `clean_text_by_language` in `01_data_preparation.ipynb`:
    - Replace URLs with `urltoken`
    - Replace @usernames with `usertoken`
    - Lowercase and filter characters by language (`english` vs `myanmar`)
    - Normalize whitespace
    """
    if not isinstance(text, str) or not text.strip():
        return ""

    cleaned = text
    lang = (language or detect_language(cleaned)).lower().strip()

    # Preserve URL & @username signals as tokens instead of deleting completely
    cleaned = re.sub(
        r"http\S+|www\.\S+|https\S+", " urltoken ", cleaned, flags=re.MULTILINE
    )
    cleaned = re.sub(r"@\w+", " usertoken ", cleaned)

    if lang == "english":
        cleaned = cleaned.lower()
        cleaned = re.sub(r"[^a-z0-9\s]", " ", cleaned)
    elif lang == "myanmar":
        cleaned = cleaned.lower()
        # Keep Myanmar Unicode (\u1000-\u109F), Myanmar Extended (\uAA60-\uAA7F), English letters, and digits
        cleaned = re.sub(r"[^\u1000-\u109F\uAA60-\uAA7Fa-z0-9\s]", " ", cleaned)
    else:
        cleaned = cleaned.lower()
        cleaned = re.sub(r"[^\u1000-\u109F\uAA60-\uAA7Fa-z0-9\s]", " ", cleaned)

    return re.sub(r"\s+", " ", cleaned).strip()


def clean_text_by_language(row) -> str:
    """Row-compatible wrapper matching the notebook function signature."""
    return clean_text_value(str(row["text"]), str(row["language"]))