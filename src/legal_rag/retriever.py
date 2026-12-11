import re
from typing import Any, Dict, List

from db import (
    get_db_connection,
    get_guidelines_by_category,
    get_laws_by_category,
)


def _tokenize(text: str) -> set:
    if not text:
        return set()
    tokens = re.findall(r"[\u1000-\u109F]+|[a-zA-Z0-9_]+", str(text).lower())
    return {tok for tok in tokens if len(tok) > 1 or re.match(r"[\u1000-\u109F]", tok)}


def format_steps_spaced(text: str) -> str:
    """Put numbered steps (၁။, ၂။, 1., etc.) on separate lines with blank-line spacing."""
    if not text:
        return ""
    s = str(text).replace("\r\n?", "\n").strip()
    s = re.sub(r"(?:^|\n|\s+)([၀-၉0-9]+\s*(?:။|\.))(?=\s|\S)", r"\n\n\1", s)
    s = re.sub(r"\n{3,}", "\n\n", s).strip()
    return s


def build_law_full_label(law: Dict[str, Any], lang: str = "my") -> str:
    """Build full label: Law Name + Section/ပုဒ်မ + Section Title."""
    if not isinstance(law, dict):
        return ""
    if lang == "my":
        law_name = (law.get("law_name_my") or law.get("law_name_en") or "").strip()
        sec_title = (law.get("section_title_my") or law.get("section_title_en") or "").strip()
        sec_label = f"ပုဒ်မ {str(law.get('section_number')).strip()}" if law.get("section_number") else ""
    else:
        law_name = (law.get("law_name_en") or law.get("law_name_my") or "").strip()
        sec_title = (law.get("section_title_en") or law.get("section_title_my") or "").strip()
        sec_label = f"Section {str(law.get('section_number')).strip()}" if law.get("section_number") else ""

    parts = [p for p in (law_name, sec_label, sec_title) if p]
    return " — ".join(parts)


def _score_row(query_tokens: set, row: Dict[str, Any], category_key: str, fields: List[str]) -> float:
    doc_text = " ".join(str(row.get(f) or "") for f in fields)
    doc_tokens = _tokenize(doc_text)
    overlap = float(len(query_tokens & doc_tokens))

    row_cat = str(row.get("crime_category") or row.get("category") or "").strip().lower()
    cat_q = (category_key or "").strip().lower()
    cat_bonus = 4.0 if (cat_q and row_cat and (cat_q == row_cat or cat_q in row_cat or row_cat in cat_q)) else 0.0
    return overlap + cat_bonus


def retrieve_laws_rag(
    query_text: str,
    category: str,
    is_threat: bool = True,
    top_k: int = 2,
) -> List[Dict[str, Any]]:
    if not is_threat:
        return []

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT
                id,
                law_name_my,
                law_name_en,
                section_number,
                section_title_my,
                section_title_en,
                crime_category,
                description_my,
                description_en,
                examples_my,
                examples_en,
                punishment_my,
                punishment_en,
                max_imprisonment,
                fine_info,
                source_reference
            FROM law_sections
            """
        )
        rows = cursor.fetchall() or []
    except Exception:
        rows = []
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

    if not rows:
        try:
            results = get_laws_by_category(category)[:top_k]
        except Exception:
            results = []
    else:
        q_tokens = _tokenize(f"{query_text or ''} {category or ''}")
        law_fields = [
            "law_name_my",
            "law_name_en",
            "section_number",
            "section_title_my",
            "section_title_en",
            "crime_category",
            "description_my",
            "description_en",
            "examples_my",
            "examples_en",
        ]
        ranked = [( _score_row(q_tokens, r, category, law_fields), r ) for r in rows]
        ranked.sort(key=lambda item: item[0], reverse=True)
        positive = [item[1] for item in ranked if item[0] > 0]
        if positive:
            results = positive[:top_k]
        else:
            try:
                results = get_laws_by_category(category)[:top_k]
            except Exception:
                results = [item[1] for item in ranked[:top_k]]

    enriched = []
    for item in results:
        row_copy = dict(item)
        row_copy["formatted_law_my"] = build_law_full_label(row_copy, "my")
        row_copy["formatted_law_en"] = build_law_full_label(row_copy, "en")
        enriched.append(row_copy)
    return enriched


def retrieve_guidelines_rag(
    query_text: str,
    category: str,
    top_k: int = 2,
) -> List[Dict[str, Any]]:
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT
                guideline_id,
                title,
                title_en,
                title_my,
                category,
                description,
                description_en,
                description_my,
                severity_level
            FROM guidelines
            """
        )
        rows = cursor.fetchall() or []
    except Exception:
        rows = []
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

    if not rows:
        try:
            selected = get_guidelines_by_category(category)[:top_k]
        except Exception:
            selected = []
    else:
        q_tokens = _tokenize(f"{query_text or ''} {category or ''}")
        guide_fields = [
            "title",
            "title_en",
            "title_my",
            "category",
            "description",
            "description_en",
            "description_my",
        ]
        ranked = [( _score_row(q_tokens, r, category, guide_fields), r ) for r in rows]
        ranked.sort(key=lambda item: item[0], reverse=True)
        positive = [item[1] for item in ranked if item[0] > 0]
        selected = positive[:top_k] if positive else [item[1] for item in ranked[:top_k]]

    enriched = []
    for item in selected:
        row_copy = dict(item)
        raw_my = row_copy.get("description_my") or row_copy.get("description") or ""
        raw_en = row_copy.get("description_en") or row_copy.get("description") or ""
        row_copy["description_my"] = format_steps_spaced(raw_my)
        row_copy["description_en"] = format_steps_spaced(raw_en)
        enriched.append(row_copy)
    return enriched