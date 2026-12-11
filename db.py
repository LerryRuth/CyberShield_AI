import os
from dotenv import load_dotenv
import mysql.connector
from mysql.connector import Error

load_dotenv()


def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "cybershield_db"),
        charset="utf8mb4",
    )


def test_connection():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT DATABASE(), VERSION()")
        db_name, version = cursor.fetchone()
        print(f"Connected to {db_name} (MySQL {version})")
        return True
    except Error as err:
        print(f"Database connection error: {err}")
        return False
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


def _normalize_confidence(confidence_score):
    if confidence_score is None:
        return None
    try:
        val = float(confidence_score)
    except (TypeError, ValueError):
        return None

    # 94.5 လို percentage လာရင် 0.9450 ပြောင်းမယ်၊ DECIMAL(5, 4) max 0.9999 မကျော်အောင် clamp လုပ်မယ်
    if val > 1.0 and val <= 100.0:
        val = val / 100.0
    return round(max(0.0, min(val, 0.9999)), 4)


def create_submission(
    input_type: str,
    user_id=None,
    raw_text=None,
    screenshot_path=None,
    ocr_extracted_text=None,
    ocr_status: str = "not_required",
):
    if input_type not in ("text", "screenshot"):
        raise ValueError("input_type must be 'text' or 'screenshot'")
    if ocr_status not in ("not_required", "pending", "completed", "failed"):
        raise ValueError("invalid ocr_status")

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO submissions (
                user_id,
                input_type,
                raw_text,
                screenshot_path,
                ocr_extracted_text,
                ocr_status
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (
                user_id,
                input_type,
                raw_text,
                screenshot_path,
                ocr_extracted_text,
                ocr_status,
            ),
        )
        conn.commit()
        return cursor.lastrowid
    except Error:
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


def get_laws_by_category(crime_category: str):
    if not crime_category or crime_category.strip().lower() in ("safe", "normal", "none", "unknown"):
        return []

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT *
            FROM law_sections
            WHERE LOWER(TRIM(crime_category)) = LOWER(TRIM(%s))
            ORDER BY id ASC
            """,
            (crime_category,),
        )
        return cursor.fetchall()
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


def get_guidelines_by_category(category: str):
    if not category:
        return []

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT *
            FROM guidelines
            WHERE LOWER(TRIM(category)) = LOWER(TRIM(%s))
            ORDER BY guideline_id ASC
            """,
            (category,),
        )
        return cursor.fetchall()
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


def create_detection_result(
    submission_id: int,
    predicted_category: str,
    confidence_score=None,
    is_threat=None,
    detected_language: str = "auto",
    matched_guideline_id=None,
    matched_law_section_id=None,
):
    category = (predicted_category or "unknown").strip()
    if is_threat is None:
        threat_flag = 0 if category.lower() in ("safe", "normal", "none", "unknown") else 1
    else:
        threat_flag = 1 if is_threat else 0

    conf_val = _normalize_confidence(confidence_score)

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO detection_results (
                submission_id,
                detected_language,
                predicted_category,
                confidence_score,
                is_threat,
                matched_guideline_id,
                matched_law_section_id
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                submission_id,
                (detected_language or "auto")[:20],
                category,
                conf_val,
                threat_flag,
                matched_guideline_id,
                matched_law_section_id,
            ),
        )
        conn.commit()
        return cursor.lastrowid
    except Error:
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


def get_recent_history(user_id=None, limit: int = 20):
    if user_id is None:
        return []

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT
                dr.result_id,
                dr.submission_id,
                dr.detected_language,
                dr.predicted_category,
                dr.confidence_score,
                dr.is_threat,
                dr.matched_guideline_id,
                dr.matched_law_section_id,
                dr.analyzed_at,
                s.input_type,
                s.raw_text,
                s.screenshot_path,
                s.ocr_extracted_text,
                s.ocr_status,
                s.submitted_at,
                ls.section_number,
                ls.law_name_en,
                ls.law_name_my,
                ls.section_title_en,
                ls.section_title_my,
                ls.description_en AS law_description_en,
                ls.description_my AS law_description_my,
                ls.punishment_en,
                ls.punishment_my,
                g.title AS guideline_title,
                g.title_en AS guideline_title_en,
                g.title_my AS guideline_title_my,
                g.description AS guideline_description,
                g.description_en AS guideline_description_en,
                g.description_my AS guideline_description_my,
                g.severity_level
            FROM detection_results dr
            JOIN submissions s ON dr.submission_id = s.submission_id
            LEFT JOIN law_sections ls ON dr.matched_law_section_id = ls.id
            LEFT JOIN guidelines g ON dr.matched_guideline_id = g.guideline_id
            WHERE s.user_id = %s
            ORDER BY dr.analyzed_at DESC, dr.result_id DESC
            LIMIT %s
            """,
            (user_id, int(limit)),
        )
        return cursor.fetchall()
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


def delete_history_item(result_id: int, user_id: int) -> bool:
    if not user_id:
        return False

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT dr.submission_id
            FROM detection_results dr
            JOIN submissions s ON dr.submission_id = s.submission_id
            WHERE dr.result_id = %s AND s.user_id = %s
            LIMIT 1
            """,
            (int(result_id), int(user_id)),
        )
        row = cursor.fetchone()
        if not row:
            return False

        # ON DELETE CASCADE ကြောင့် submission ဖျက်လိုက်ရင် သက်ဆိုင်ရာ detection_results ပါ ရှင်းသွားမယ်
        cursor.execute(
            "DELETE FROM submissions WHERE submission_id = %s AND user_id = %s",
            (row["submission_id"], int(user_id)),
        )
        conn.commit()
        return cursor.rowcount > 0
    except Error:
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


def clear_user_history(user_id: int) -> int:
    if not user_id:
        return 0

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM submissions WHERE user_id = %s",
            (int(user_id),),
        )
        conn.commit()
        return cursor.rowcount
    except Error:
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


def create_user_report(
    reported_category: str,
    result_id=None,
    user_id=None,
    notes=None,
):
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO user_reports (
                result_id,
                user_id,
                reported_category,
                notes
            )
            VALUES (%s, %s, %s, %s)
            """,
            (result_id, user_id, (reported_category or "").strip(), notes),
        )
        conn.commit()
        return cursor.lastrowid
    except Error:
        if conn:
            conn.rollback()
        raise
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


if __name__ == "__main__":
    test_connection()