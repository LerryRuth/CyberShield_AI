from functools import wraps
import hashlib
from io import BytesIO
import json
import os
from pathlib import Path
from uuid import uuid4
from flask import (
    Flask,
    jsonify,
    redirect,
    render_template,
    request,
    send_file,
    send_from_directory,
    session,
    url_for,
)
import mysql.connector
from mysql.connector import Error
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

from db import (
    clear_user_history,
    create_detection_result,
    create_submission,
    delete_history_item,
    get_db_connection,
    get_recent_history,
)
from src.detection.predictor import get_predictor
from src.legal_rag import (
    build_law_full_label,
    format_steps_spaced,
    retrieve_guidelines_rag,
    retrieve_laws_rag,
)
from src.preprocessing.ocr import extract_text_from_image
from src.reporting import build_scan_report_pdf_bytes

try:
    from src.translation import translate_text  # ရှိရင် post-prediction UI display helper အဖြစ်သုံးမယ်
except ImportError:
    translate_text = None

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_FOLDER = Path(os.environ.get("UPLOAD_FOLDER", BASE_DIR / "static" / "uploads" / "scans"))
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
MAX_UPLOAD_MB = 8

app = Flask(__name__, template_folder="templates", static_folder="static")
app.secret_key = os.environ.get("SECRET_KEY", "cybershield-dev-secret-key-change-in-prod")
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_MB * 1024 * 1024


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if "user_id" not in session:
            return redirect(url_for("login"))
        return f(*args, **kwargs)

    return decorated


def api_login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({"ok": False, "error": "unauthorized", "message": "Please sign in first."}), 401
        return f(*args, **kwargs)

    return decorated


def _allowed_image(filename: str) -> bool:
    if not filename or "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[-1].lower()
    return ext in ALLOWED_EXTENSIONS


def _save_screenshot_bytes(image_bytes: bytes, original_filename: str) -> str:
    UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)
    ext = Path(secure_filename(original_filename)).suffix.lower() or ".png"
    if ext not in {".png", ".jpg", ".jpeg", ".webp"}:
        ext = ".png"
    unique_name = f"{uuid4().hex}{ext}"
    full_path = UPLOAD_FOLDER / unique_name
    with open(full_path, "wb") as f:
        f.write(image_bytes)
    try:
        return str(full_path.relative_to(BASE_DIR)).replace("\\", "/")
    except ValueError:
        return str(full_path).replace("\\", "/")


def _safe_translate_for_ui(text: str, target_lang: str) -> str:
    if not text or not callable(translate_text):
        return text
    try:
        return translate_text(text, target_lang=target_lang) or text
    except TypeError:
        try:
            return translate_text(text, target_lang) or text
        except Exception:
            return text
    except Exception:
        return text


def _serialize_history_row(row: dict) -> dict:
    conf_raw = row.get("confidence_score")
    conf_float = float(conf_raw) if conf_raw is not None else 0.0
    category = row.get("predicted_category") or "unknown"
    is_threat = bool(row.get("is_threat"))
    raw_text = row.get("raw_text") or ""
    ocr_text = row.get("ocr_extracted_text") or ""
    display_text = raw_text.strip() or ocr_text.strip() or "[Screenshot OCR]"

    return {
        "result_id": row.get("result_id"),
        "submission_id": row.get("submission_id"),
        "input_type": row.get("input_type") or "text",
        "raw_text": raw_text,
        "ocr_extracted_text": ocr_text,
        "display_text": display_text,
        "detected_language": row.get("detected_language") or "auto",
        "category": category,
        "is_threat": is_threat,
        "confidence": round(conf_float, 4),
        "confidence_pct": f"{round(conf_float * 100)}%",
        "matched_law_section_id": row.get("matched_law_section_id"),
        "matched_guideline_id": row.get("matched_guideline_id"),
        "law_section": {
            "section_number": row.get("section_number"),
            "law_name_en": row.get("law_name_en"),
            "law_name_my": row.get("law_name_my"),
            "section_title_en": row.get("section_title_en"),
            "section_title_my": row.get("section_title_my"),
            "formatted_law_en": build_law_full_label(row, "en"),
            "formatted_law_my": build_law_full_label(row, "my"),
            "description_en": row.get("law_description_en"),
            "description_my": row.get("law_description_my"),
            "punishment_en": row.get("punishment_en"),
            "punishment_my": row.get("punishment_my"),
        }
        if row.get("matched_law_section_id")
        else None,
        "guideline": {
            "title": row.get("guideline_title"),
            "title_en": row.get("guideline_title_en"),
            "title_my": row.get("guideline_title_my"),
            "description": format_steps_spaced(row.get("guideline_description") or ""),
            "description_en": format_steps_spaced(row.get("guideline_description_en") or ""),
            "description_my": format_steps_spaced(row.get("guideline_description_my") or ""),
            "severity_level": row.get("severity_level"),
        }
        if row.get("matched_guideline_id")
        else None,
        "analyzed_at": row["analyzed_at"].isoformat() if hasattr(row.get("analyzed_at"), "isoformat") else row.get("analyzed_at"),
    }


def _parse_json_list(val):
    if isinstance(val, list):
        return val
    if isinstance(val, str) and val.strip():
        try:
            parsed = json.loads(val)
            return parsed if isinstance(parsed, list) else []
        except Exception:
            return []
    return []


def _parse_json_dict(val):
    if isinstance(val, dict):
        return val
    if isinstance(val, str) and val.strip():
        try:
            parsed = json.loads(val)
            return parsed if isinstance(parsed, dict) else None
        except Exception:
            return None
    return None


def _parse_bool(val, default: bool = False) -> bool:
    if isinstance(val, bool):
        return val
    if isinstance(val, (int, float)):
        return bool(val)
    if isinstance(val, str):
        s = val.strip().lower()
        if s in ("1", "true", "yes", "on"):
            return True
        if s in ("0", "false", "no", "off", ""):
            return False
    return default


@app.route("/")
def home():
    return render_template("index.html", user=session)


@app.route("/about")
def about():
    return render_template("about.html", user=session)


@app.route("/features")
def features():
    return render_template("feature.html", user=session)


@app.route("/login")
def login():
    if "user_id" in session:
        if session.get("role") == "admin":
            return redirect(url_for("admin_bp.admin_dashboard_page"))
        return redirect(url_for("dashboard"))
    return render_template("login.html")


@app.route("/register")
def register():
    if "user_id" in session:
        if session.get("role") == "admin":
            return redirect(url_for("admin_bp.admin_dashboard_page"))
        return redirect(url_for("dashboard"))
    return render_template("login.html")


@app.route("/dashboard")
@login_required
def dashboard():
    return render_template("dashboard.html", user=session)


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.route("/api/auth/session", methods=["GET"])
def api_session():
    if "user_id" not in session:
        return jsonify({"ok": True, "authenticated": False, "user": None}), 200
    return jsonify({
        "ok": True,
        "authenticated": True,
        "user": {
            "user_id": session.get("user_id"),
            "full_name": session.get("full_name"),
            "email": session.get("email"),
            "role": session.get("role", "user"),
        },
    }), 200


@app.route("/api/auth/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or request.form
    full_name = (data.get("fullName") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    keep_signed_in = bool(data.get("keepSignedIn", True))

    if not full_name:
        return jsonify({"ok": False, "error": "full_name_required"}), 400
    if not email or "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"ok": False, "error": "invalid_email"}), 400
    if len(password) < 6 or len(password) > 12:
        return jsonify({"ok": False, "error": "invalid_password"}), 400

    password_hash = generate_password_hash(password)

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT user_id FROM users WHERE email = %s", (email,))
        if cursor.fetchone():
            return jsonify({"ok": False, "error": "email_exists"}), 409

        cursor.execute(
            """
            INSERT INTO users (full_name, email, password_hash, role)
            VALUES (%s, %s, %s, 'user')
            """,
            (full_name, email, password_hash),
        )
        conn.commit()
        user_id = cursor.lastrowid

        session.permanent = keep_signed_in
        session["user_id"] = user_id
        session["full_name"] = full_name
        session["email"] = email
        session["role"] = "user"

        return jsonify({
            "ok": True,
            "user": {
                "user_id": user_id,
                "full_name": full_name,
                "email": email,
                "role": "user",
            },
            "redirect_url": url_for("dashboard"),
        }), 201

    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/auth/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or request.form
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    keep_signed_in = bool(data.get("keepSignedIn", True))

    if not email or not password:
        return jsonify({"ok": False, "error": "missing_credentials"}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT user_id, full_name, email, password_hash, role
            FROM users
            WHERE email = %s
            LIMIT 1
            """,
            (email,),
        )
        user = cursor.fetchone()

        if not user or not check_password_hash(user["password_hash"], password):
            return jsonify({"ok": False, "error": "invalid_credentials"}), 401

        session.permanent = keep_signed_in
        session["user_id"] = user["user_id"]
        session["full_name"] = user["full_name"]
        session["email"] = user["email"]
        session["role"] = user["role"]

        redirect_url = (
            url_for("admin_bp.admin_dashboard_page")
            if user.get("role") == "admin"
            else url_for("dashboard")
        )

        return jsonify({
            "ok": True,
            "user": {
                "user_id": user["user_id"],
                "full_name": user["full_name"],
                "email": user["email"],
                "role": user["role"],
            },
            "redirect_url": redirect_url,
        }), 200

    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/scan", methods=["POST"])
@api_login_required
def api_scan():
    user_id = session.get("user_id")
    ui_lang = (request.form.get("lang") or (request.get_json(silent=True) or {}).get("lang") or "en").lower().strip()
    if ui_lang not in ("en", "my"):
        ui_lang = "en"

    json_payload = request.get_json(silent=True) or {}
    raw_text = (request.form.get("text") if request.form else None)
    if raw_text is None:
        raw_text = json_payload.get("text") or ""
    raw_text = str(raw_text).strip()

    uploaded_file = request.files.get("screenshot") or request.files.get("file")
    has_file = bool(uploaded_file and uploaded_file.filename)

    if not raw_text and not has_file:
        return jsonify({
            "ok": False,
            "error": "empty_input",
            "message": "Please enter text or upload a screenshot.",
        }), 400

    screenshot_path = None
    ocr_extracted_text = None
    ocr_status = "not_required"
    input_type = "text"
    evidence_filename = ""
    evidence_sha256 = ""

    if has_file:
        if not _allowed_image(uploaded_file.filename):
            return jsonify({
                "ok": False,
                "error": "unsupported_file_type",
                "message": "Only PNG, JPG, JPEG, and WEBP images are supported.",
            }), 400

        image_bytes = uploaded_file.read()
        if not image_bytes:
            return jsonify({
                "ok": False,
                "error": "empty_file",
                "message": "Uploaded image is empty.",
            }), 400

        evidence_filename = uploaded_file.filename
        evidence_sha256 = hashlib.sha256(image_bytes).hexdigest()

        input_type = "screenshot"
        ocr_status = "pending"
        screenshot_path = _save_screenshot_bytes(image_bytes, uploaded_file.filename)

        extracted = extract_text_from_image(image_bytes, lang="mya+eng", psm=6, clean_noise=True)
        if extracted and extracted.strip():
            ocr_extracted_text = extracted.strip()
            ocr_status = "completed"
        else:
            ocr_status = "failed"

    combined_parts = [part for part in (raw_text, ocr_extracted_text or "") if part]
    model_input_text = "\n".join(combined_parts).strip()

    try:
        submission_id = create_submission(
            input_type=input_type,
            user_id=user_id,
            raw_text=raw_text or None,
            screenshot_path=screenshot_path,
            ocr_extracted_text=ocr_extracted_text,
            ocr_status=ocr_status,
        )
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500

    if not model_input_text:
        return jsonify({
            "ok": False,
            "error": "ocr_no_text",
            "submission_id": submission_id,
            "ocr_status": ocr_status,
            "evidence_filename": evidence_filename,
            "evidence_sha256": evidence_sha256,
            "message": "Could not extract readable text from the screenshot.",
        }), 422

    try:
        predictor = get_predictor()
        pred = predictor.predict(model_input_text)
    except Exception as err:
        return jsonify({
            "ok": False,
            "error": "prediction_error",
            "submission_id": submission_id,
            "detail": str(err),
        }), 500

    category = pred.get("category") or "unknown"
    is_threat = bool(pred.get("is_threat", False))
    confidence = pred.get("confidence")
    detected_language = pred.get("language") or "auto"

    laws = retrieve_laws_rag(model_input_text, category, is_threat=is_threat, top_k=2)
    guidelines = retrieve_guidelines_rag(model_input_text, category, top_k=2)

    matched_law_id = laws[0]["id"] if laws else None
    matched_guideline_id = guidelines[0]["guideline_id"] if guidelines else None

    try:
        result_id = create_detection_result(
            submission_id=submission_id,
            predicted_category=category,
            confidence_score=confidence,
            is_threat=is_threat,
            detected_language=detected_language,
            matched_guideline_id=matched_guideline_id,
            matched_law_section_id=matched_law_id,
        )
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500

    conf_float = float(confidence) if confidence is not None else 0.0
    conf_clamped = max(0.0, min(conf_float, 1.0))

    translated_category = _safe_translate_for_ui(category, ui_lang) if ui_lang == "my" else category

    return jsonify({
        "ok": True,
        "result_id": result_id,
        "submission_id": submission_id,
        "input_type": input_type,
        "raw_text": raw_text,
        "ocr_extracted_text": ocr_extracted_text or "",
        "ocr_status": ocr_status,
        "evidence_filename": evidence_filename,
        "evidence_sha256": evidence_sha256,
        "detected_language": detected_language,
        "category": category,
        "translated_category": translated_category,
        "is_threat": is_threat,
        "confidence": round(conf_clamped, 4),
        "confidence_pct": f"{round(conf_clamped * 100)}%",
        "laws": laws,
        "guidelines": guidelines,
    }), 200


@app.route("/api/scan/report.pdf", methods=["POST"])
@api_login_required
def api_scan_report_pdf():
    try:
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or not data:
            data = request.form.to_dict() if request.form else {}

        lang = str(data.get("lang") or "my").lower().strip()
        if lang not in ("en", "my"):
            lang = "my"

        category = str(data.get("category") or "unknown").strip()
        is_threat = _parse_bool(data.get("is_threat", False), default=False)
        query_text = str(data.get("raw_text") or data.get("ocr_extracted_text") or category).strip()

        parsed_laws = _parse_json_list(data.get("laws"))
        parsed_law_section = _parse_json_dict(data.get("law_section"))
        laws = (
            parsed_laws
            if parsed_laws
            else (
                [parsed_law_section]
                if parsed_law_section
                else retrieve_laws_rag(query_text, category, is_threat=is_threat, top_k=2)
            )
        )

        parsed_guidelines = _parse_json_list(data.get("guidelines"))
        parsed_guideline = _parse_json_dict(data.get("guideline"))
        guidelines = (
            parsed_guidelines
            if parsed_guidelines
            else (
                [parsed_guideline]
                if parsed_guideline
                else retrieve_guidelines_rag(query_text, category, top_k=2)
            )
        )

        report_code = str(data.get("report_code") or "").strip()
        if not report_code and data.get("result_id"):
            report_code = f"CS-{data['result_id']}"

        report_payload = {
            "report_code": report_code,
            "category": category,
            "is_threat": is_threat,
            "confidence": data.get("confidence"),
            "confidence_pct": data.get("confidence_pct"),
            "input_type": data.get("input_type") or "text",
            "source_platform": data.get("source_platform") or "",
            "incident_time": data.get("incident_time") or "",
            "suspect_info": data.get("suspect_info") or "",
            "evidence_filename": data.get("evidence_filename") or "",
            "evidence_sha256": data.get("evidence_sha256") or "",
            "raw_text": data.get("raw_text") or "",
            "ocr_extracted_text": data.get("ocr_extracted_text") or "",
            "laws": laws,
            "guidelines": guidelines,
        }

        pdf_bytes = build_scan_report_pdf_bytes(report_payload, lang=lang)
        if not isinstance(pdf_bytes, (bytes, bytearray)) or len(pdf_bytes) < 100:
            return jsonify({
                "ok": False,
                "error": "empty_pdf",
                "message": "PDF generator returned empty content. Check src/reporting.py.",
            }), 500

        raw_bytes = bytes(pdf_bytes)
        download_filename = f"{report_code or 'cybershield-scan-report'}-{lang}.pdf"
        return send_file(
            BytesIO(raw_bytes),
            mimetype="application/pdf",
            as_attachment=True,
            download_name=download_filename,
        )
    except Exception as err:
        print("[PDF Route Error]:", err)
        return jsonify({
            "ok": False,
            "error": "pdf_generation_failed",
            "message": str(err),
        }), 500


@app.route("/api/history", methods=["GET"])
@api_login_required
def api_get_history():
    user_id = session.get("user_id")
    limit_arg = request.args.get("limit", "20")
    try:
        limit = max(1, min(int(limit_arg), 100))
    except ValueError:
        limit = 20

    try:
        rows = get_recent_history(user_id=user_id, limit=limit)
        items = [_serialize_history_row(r) for r in rows]
        return jsonify({"ok": True, "history": items}), 200
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500


@app.route("/api/history/<int:result_id>", methods=["DELETE"])
@api_login_required
def api_delete_history_item(result_id: int):
    user_id = session.get("user_id")
    try:
        deleted = delete_history_item(result_id=result_id, user_id=user_id)
        if not deleted:
            return jsonify({"ok": False, "error": "not_found"}), 404
        return jsonify({"ok": True, "deleted_id": result_id}), 200
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500


@app.route("/api/history", methods=["DELETE"])
@api_login_required
def api_clear_history():
    user_id = session.get("user_id")
    try:
        removed_count = clear_user_history(user_id=user_id)
        return jsonify({"ok": True, "removed_count": removed_count}), 200
    except Error as err:
        return jsonify({"ok": False, "error": "db_error", "detail": str(err)}), 500


@app.route("/js/<path:filename>")
def serve_js(filename):
    return send_from_directory("static/js", filename)


from admin_routes import admin_bp

app.register_blueprint(admin_bp)


if __name__ == "__main__":
    app.run(debug=True)

    