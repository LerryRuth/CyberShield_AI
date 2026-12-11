from functools import wraps
from flask import Blueprint, jsonify, redirect, render_template, request, session, url_for
from mysql.connector import Error
from werkzeug.security import generate_password_hash

from db import get_db_connection

admin_bp = Blueprint("admin_bp", __name__)

CANONICAL_CATEGORIES = {
    "cyberbullying": "CyberBullying",
    "cyber bullying": "CyberBullying",
    "bullying": "CyberBullying",
    "threat": "CyberBullying",
    "harassment": "Harassment",
    "sexual harassment": "Harassment",
    "online harassment": "Harassment",
    "onlinescam": "OnlineScam",
    "online scam": "OnlineScam",
    "scam": "OnlineScam",
    "fraud": "OnlineScam",
    "phishing": "OnlineScam",
    "misinformation": "Misinformation",
    "disinformation": "Misinformation",
    "fake news": "Misinformation",
    "safety": "Safety",
    "safe": "Safety",
    "normal": "Safety",
}


def normalize_category(raw_cat: str) -> str:
    cleaned = (raw_cat or "").strip()
    if not cleaned:
        return ""
    key = " ".join(cleaned.lower().replace("_", " ").replace("-", " ").split())
    return CANONICAL_CATEGORIES.get(key, cleaned)


def get_db():
    return get_db_connection()


def _wants_json() -> bool:
    if request.path.startswith("/api/"):
        return True
    accept = request.headers.get("Accept", "")
    return request.is_json or ("application/json" in accept and "text/html" not in accept)


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user_id = session.get("user_id")
        if not user_id:
            if _wants_json():
                return jsonify({"ok": False, "error": "unauthorized", "message": "Please sign in first."}), 401
            return redirect(url_for("login"))

        conn = None
        cursor = None
        try:
            conn = get_db()
            cursor = conn.cursor(dictionary=True)
            cursor.execute(
                "SELECT user_id, full_name, email, role FROM users WHERE user_id = %s LIMIT 1",
                (user_id,),
            )
            user = cursor.fetchone()
            if not user or user.get("role") != "admin":
                session["role"] = user.get("role", "user") if user else "user"
                if _wants_json():
                    return jsonify({"ok": False, "error": "forbidden", "message": "Admin access required."}), 403
                return redirect(url_for("dashboard"))

            session["role"] = "admin"
            request.admin_user = user
            return fn(*args, **kwargs)
        except Error as err:
            return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
        finally:
            if cursor:
                cursor.close()
            if conn and conn.is_connected():
                conn.close()

    return wrapper


@admin_bp.route("/admin", methods=["GET"])
@admin_required
def admin_dashboard_page():
    return render_template("admin.html", user=session)


# --- 0. OVERVIEW STATS ---
@admin_bp.route("/api/admin/overview", methods=["GET"])
@admin_required
def api_admin_overview():
    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT COUNT(*) AS total_users FROM users WHERE LOWER(COALESCE(role, 'user')) != 'admin'")
        total_users = int((cursor.fetchone() or {}).get("total_users") or 0)

        cursor.execute("SELECT COUNT(*) AS total_submissions FROM submissions")
        total_submissions = int((cursor.fetchone() or {}).get("total_submissions") or 0)

        cursor.execute(
            """
            SELECT
                COUNT(*) AS total_results,
                SUM(CASE WHEN is_threat = 1 THEN 1 ELSE 0 END) AS threat_count,
                SUM(CASE WHEN is_threat = 0 THEN 1 ELSE 0 END) AS safe_count
            FROM detection_results
            """
        )
        res_stats = cursor.fetchone() or {}
        threat_count = int(res_stats.get("threat_count") or 0)
        safe_count = int(res_stats.get("safe_count") or 0)

        cursor.execute("SELECT COUNT(*) AS pending_reports FROM user_reports WHERE status = 'pending'")
        pending_reports = int((cursor.fetchone() or {}).get("pending_reports") or 0)

        cursor.execute(
            """
            SELECT predicted_category, COUNT(*) AS cnt
            FROM detection_results
            GROUP BY predicted_category
            """
        )
        cat_counts = {
            "CyberBullying": 0,
            "Harassment": 0,
            "OnlineScam": 0,
            "Misinformation": 0,
            "Safety": 0,
        }
        for row in cursor.fetchall():
            norm_cat = normalize_category(row.get("predicted_category") or "")
            cnt = int(row.get("cnt") or 0)
            if norm_cat in cat_counts:
                cat_counts[norm_cat] += cnt
            elif norm_cat:
                cat_counts[norm_cat] = cat_counts.get(norm_cat, 0) + cnt

        return jsonify({
            "ok": True,
            "stats": {
                "total_users": total_users,
                "total_scans": total_submissions,
                "threat_detected": threat_count,
                "safe_count": safe_count,
                "pending_reports": pending_reports,
                "category_breakdown": cat_counts,
            },
        }), 200
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# --- 1. VIEW USERS ---
@admin_bp.route("/api/admin/users", methods=["GET"])
@admin_required
def api_admin_users():
    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT
                u.user_id,
                u.full_name,
                u.email,
                u.role,
                u.created_at,
                COUNT(s.submission_id) AS scan_count
            FROM users u
            LEFT JOIN submissions s ON s.user_id = u.user_id
            WHERE LOWER(COALESCE(u.role, 'user')) != 'admin'
            GROUP BY u.user_id, u.full_name, u.email, u.role, u.created_at
            ORDER BY u.created_at DESC, u.user_id DESC
            """
        )
        users = cursor.fetchall()

        user_ids = [u["user_id"] for u in users if u.get("user_id") is not None]
        submissions_by_user = {uid: [] for uid in user_ids}

        if user_ids:
            placeholders = ", ".join(["%s"] * len(user_ids))
            cursor.execute(
                f"""
                SELECT
                    s.submission_id,
                    s.user_id,
                    s.input_type,
                    s.raw_text,
                    s.ocr_extracted_text,
                    s.submitted_at,
                    dr.predicted_category,
                    dr.is_threat
                FROM submissions s
                LEFT JOIN detection_results dr ON dr.submission_id = s.submission_id
                WHERE s.user_id IN ({placeholders})
                ORDER BY s.submitted_at DESC, s.submission_id DESC
                """,
                tuple(user_ids),
            )
            sub_rows = cursor.fetchall()
            for sub in sub_rows:
                uid = sub.get("user_id")
                if uid not in submissions_by_user:
                    continue

                submitted_val = sub.get("submitted_at")
                if hasattr(submitted_val, "isoformat"):
                    submitted_str = submitted_val.isoformat()
                elif submitted_val is not None:
                    submitted_str = str(submitted_val)
                else:
                    submitted_str = ""

                raw_txt = (sub.get("raw_text") or "").strip()
                ocr_txt = (sub.get("ocr_extracted_text") or "").strip()
                combined_txt = raw_txt or ocr_txt

                submissions_by_user[uid].append({
                    "submission_id": sub.get("submission_id"),
                    "input_type": sub.get("input_type") or "text",
                    "raw_text": raw_txt,
                    "ocr_extracted_text": ocr_txt,
                    "text": combined_txt,
                    "predicted_category": normalize_category(sub.get("predicted_category") or ""),
                    "is_threat": bool(sub.get("is_threat")),
                    "submitted_at": submitted_str,
                })

        for row in users:
            if hasattr(row.get("created_at"), "isoformat"):
                row["created_at"] = row["created_at"].isoformat()
            elif row.get("created_at") is not None:
                row["created_at"] = str(row["created_at"])
            row["scan_count"] = int(row.get("scan_count") or 0)

            user_subs = submissions_by_user.get(row["user_id"], [])
            row["submissions"] = user_subs

            snippets = []
            for s in user_subs:
                parts = []
                if s["raw_text"]:
                    parts.append(s["raw_text"])
                if s["ocr_extracted_text"] and s["ocr_extracted_text"] != s["raw_text"]:
                    parts.append(f"[OCR] {s['ocr_extracted_text']}")
                if parts:
                    snippets.append(" / ".join(parts))
            row["scan_texts_preview"] = " | ".join(snippets)

        return jsonify({"ok": True, "users": users}), 200
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# --- 2. MANAGE GUIDELINES ---
@admin_bp.route("/api/admin/guidelines", methods=["GET"])
@admin_required
def api_get_guidelines():
    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT
                g.guideline_id,
                g.title,
                g.title_en,
                g.title_my,
                g.category,
                g.description,
                g.description_en,
                g.description_my,
                g.severity_level,
                g.managed_by,
                g.created_at,
                g.updated_at,
                u.full_name AS managed_by_name
            FROM guidelines g
            LEFT JOIN users u ON u.user_id = g.managed_by
            ORDER BY g.updated_at DESC, g.guideline_id DESC
            """
        )
        rows = cursor.fetchall()
        for r in rows:
            r["category"] = normalize_category(r.get("category") or "")
            for dt_key in ("created_at", "updated_at"):
                if hasattr(r.get(dt_key), "isoformat"):
                    r[dt_key] = r[dt_key].isoformat()
                elif r.get(dt_key) is not None:
                    r[dt_key] = str(r[dt_key])
        return jsonify({"ok": True, "guidelines": rows}), 200
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@admin_bp.route("/api/admin/guidelines", methods=["POST"])
@admin_required
def api_create_guideline():
    data = request.get_json(silent=True) or request.form or {}
    title_en = (data.get("title_en") or "").strip()
    title_my = (data.get("title_my") or "").strip()
    description_en = (data.get("description_en") or "").strip()
    description_my = (data.get("description_my") or "").strip()
    category = normalize_category(data.get("category") or "")
    severity = (data.get("severity_level") or "medium").strip().lower()

    title = title_en or title_my or (data.get("title") or "").strip()
    description = description_en or description_my or (data.get("description") or "").strip()

    if severity not in ("low", "medium", "high", "critical"):
        severity = "medium"

    if not title or not category or not description:
        return jsonify({
            "ok": False,
            "error": "validation_error",
            "message": "Title, category, and description are required.",
        }), 400

    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO guidelines (
                title, title_en, title_my,
                category,
                description, description_en, description_my,
                severity_level, managed_by
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                title,
                title_en or None,
                title_my or None,
                category,
                description,
                description_en or None,
                description_my or None,
                severity,
                request.admin_user["user_id"],
            ),
        )
        conn.commit()
        return jsonify({"ok": True, "guideline_id": cursor.lastrowid}), 201
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@admin_bp.route("/api/admin/guidelines/<int:guideline_id>", methods=["PUT"])
@admin_required
def api_update_guideline(guideline_id: int):
    data = request.get_json(silent=True) or request.form or {}
    title_en = (data.get("title_en") or "").strip()
    title_my = (data.get("title_my") or "").strip()
    description_en = (data.get("description_en") or "").strip()
    description_my = (data.get("description_my") or "").strip()
    category = normalize_category(data.get("category") or "")
    severity = (data.get("severity_level") or "medium").strip().lower()

    title = title_en or title_my or (data.get("title") or "").strip()
    description = description_en or description_my or (data.get("description") or "").strip()

    if severity not in ("low", "medium", "high", "critical"):
        severity = "medium"

    if not title or not category or not description:
        return jsonify({
            "ok": False,
            "error": "validation_error",
            "message": "Title, category, and description are required.",
        }), 400

    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE guidelines
            SET title = %s,
                title_en = %s,
                title_my = %s,
                category = %s,
                description = %s,
                description_en = %s,
                description_my = %s,
                severity_level = %s,
                managed_by = %s
            WHERE guideline_id = %s
            """,
            (
                title,
                title_en or None,
                title_my or None,
                category,
                description,
                description_en or None,
                description_my or None,
                severity,
                request.admin_user["user_id"],
                guideline_id,
            ),
        )
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"ok": False, "error": "not_found", "message": "Guideline not found."}), 404
        return jsonify({"ok": True, "guideline_id": guideline_id}), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@admin_bp.route("/api/admin/guidelines/<int:guideline_id>", methods=["DELETE"])
@admin_required
def api_delete_guideline(guideline_id: int):
    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM guidelines WHERE guideline_id = %s", (guideline_id,))
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"ok": False, "error": "not_found", "message": "Guideline not found."}), 404
        return jsonify({"ok": True, "deleted_id": guideline_id}), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# --- 3. UPLOAD / EDIT / MANAGE LAWS ---
@admin_bp.route("/api/admin/laws", methods=["GET"])
@admin_required
def api_get_laws():
    conn = None
    cursor = None
    try:
        conn = get_db()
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
                source_reference,
                uploaded_by,
                created_at,
                updated_at
            FROM law_sections
            ORDER BY id DESC
            """
        )
        rows = cursor.fetchall()
        for r in rows:
            r["crime_category"] = normalize_category(r.get("crime_category") or "")
            for dt_key in ("created_at", "updated_at"):
                if hasattr(r.get(dt_key), "isoformat"):
                    r[dt_key] = r[dt_key].isoformat()
                elif r.get(dt_key) is not None:
                    r[dt_key] = str(r[dt_key])
        return jsonify({"ok": True, "laws": rows}), 200
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@admin_bp.route("/api/admin/laws", methods=["POST"])
@admin_required
def api_create_law():
    data = request.get_json(silent=True) or request.form or {}

    section_number = (data.get("section_number") or "").strip()
    crime_category = normalize_category(data.get("crime_category") or "")
    if not section_number or not crime_category:
        return jsonify({"ok": False, "error": "validation_error", "message": "Section number and crime category are required."}), 400

    law_name_my = (data.get("law_name_my") or "").strip() or None
    law_name_en = (data.get("law_name_en") or "").strip() or None
    section_title_my = (data.get("section_title_my") or "").strip() or None
    section_title_en = (data.get("section_title_en") or "").strip() or None
    description_my = (data.get("description_my") or "").strip() or None
    description_en = (data.get("description_en") or "").strip() or None
    examples_my = (data.get("examples_my") or "").strip() or None
    examples_en = (data.get("examples_en") or "").strip() or None
    punishment_my = (data.get("punishment_my") or "").strip() or None
    punishment_en = (data.get("punishment_en") or "").strip() or None
    max_imprisonment = (data.get("max_imprisonment") or "").strip() or None
    fine_info = (data.get("fine_info") or "").strip() or None
    source_reference = (data.get("source_reference") or "").strip() or None

    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO law_sections (
                law_name_my, law_name_en, section_number,
                section_title_my, section_title_en, crime_category,
                description_my, description_en, examples_my, examples_en,
                punishment_my, punishment_en, max_imprisonment, fine_info,
                source_reference, uploaded_by
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                law_name_my, law_name_en, section_number,
                section_title_my, section_title_en, crime_category,
                description_my, description_en, examples_my, examples_en,
                punishment_my, punishment_en, max_imprisonment, fine_info,
                source_reference, request.admin_user["user_id"],
            ),
        )
        conn.commit()
        return jsonify({"ok": True, "id": cursor.lastrowid}), 201
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@admin_bp.route("/api/admin/laws/<int:law_id>", methods=["PUT"])
@admin_required
def api_update_law(law_id: int):
    data = request.get_json(silent=True) or request.form or {}

    section_number = (data.get("section_number") or "").strip()
    crime_category = normalize_category(data.get("crime_category") or "")
    if not section_number or not crime_category:
        return jsonify({
            "ok": False,
            "error": "validation_error",
            "message": "Section number and crime category are required.",
        }), 400

    law_name_my = (data.get("law_name_my") or "").strip() or None
    law_name_en = (data.get("law_name_en") or "").strip() or None
    section_title_my = (data.get("section_title_my") or "").strip() or None
    section_title_en = (data.get("section_title_en") or "").strip() or None
    description_my = (data.get("description_my") or "").strip() or None
    description_en = (data.get("description_en") or "").strip() or None
    examples_my = (data.get("examples_my") or "").strip() or None
    examples_en = (data.get("examples_en") or "").strip() or None
    punishment_my = (data.get("punishment_my") or "").strip() or None
    punishment_en = (data.get("punishment_en") or "").strip() or None
    max_imprisonment = (data.get("max_imprisonment") or "").strip() or None
    fine_info = (data.get("fine_info") or "").strip() or None
    source_reference = (data.get("source_reference") or "").strip() or None

    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE law_sections
            SET law_name_my = %s,
                law_name_en = %s,
                section_number = %s,
                section_title_my = %s,
                section_title_en = %s,
                crime_category = %s,
                description_my = %s,
                description_en = %s,
                examples_my = %s,
                examples_en = %s,
                punishment_my = %s,
                punishment_en = %s,
                max_imprisonment = %s,
                fine_info = %s,
                source_reference = %s,
                uploaded_by = %s
            WHERE id = %s
            """,
            (
                law_name_my, law_name_en, section_number,
                section_title_my, section_title_en, crime_category,
                description_my, description_en, examples_my, examples_en,
                punishment_my, punishment_en, max_imprisonment, fine_info,
                source_reference, request.admin_user["user_id"], law_id,
            ),
        )
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"ok": False, "error": "not_found", "message": "Law section not found."}), 404
        return jsonify({"ok": True, "id": law_id}), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@admin_bp.route("/api/admin/laws/<int:law_id>", methods=["DELETE"])
@admin_required
def api_delete_law(law_id: int):
    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM law_sections WHERE id = %s", (law_id,))
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"ok": False, "error": "not_found", "message": "Law section not found."}), 404
        return jsonify({"ok": True, "deleted_id": law_id}), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


# --- 4. USER REPORTS ---
@admin_bp.route("/api/admin/reports", methods=["GET"])
@admin_required
def api_get_reports():
    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT
                r.report_id,
                r.result_id,
                r.user_id,
                r.reported_category,
                r.notes,
                r.status,
                r.created_at,
                u.full_name AS reporter_name,
                u.email AS reporter_email,
                dr.predicted_category,
                dr.confidence_score
            FROM user_reports r
            LEFT JOIN users u ON u.user_id = r.user_id
            LEFT JOIN detection_results dr ON dr.result_id = r.result_id
            ORDER BY r.created_at DESC, r.report_id DESC
            """
        )
        rows = cursor.fetchall()
        for r in rows:
            r["reported_category"] = normalize_category(r.get("reported_category") or "")
            if r.get("predicted_category"):
                r["predicted_category"] = normalize_category(r.get("predicted_category") or "")
            if hasattr(r.get("created_at"), "isoformat"):
                r["created_at"] = r["created_at"].isoformat()
            elif r.get("created_at") is not None:
                r["created_at"] = str(r["created_at"])
        return jsonify({"ok": True, "reports": rows}), 200
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@admin_bp.route("/api/admin/reports/<int:report_id>", methods=["PUT"])
@admin_required
def api_update_report_status(report_id: int):
    data = request.get_json(silent=True) or request.form or {}
    status = (data.get("status") or "").strip().lower()
    if status not in ("pending", "reviewed", "resolved"):
        return jsonify({
            "ok": False,
            "error": "validation_error",
            "message": "Status must be pending, reviewed, or resolved.",
        }), 400

    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE user_reports SET status = %s WHERE report_id = %s",
            (status, report_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"ok": False, "error": "not_found", "message": "Report not found."}), 404
        return jsonify({"ok": True, "report_id": report_id, "status": status}), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


def make_admin_password_hash(plain_password: str) -> str:
    return generate_password_hash(plain_password)