import os
from flask import Flask, jsonify, render_template, request

from src.detection.predictor import ThreatPredictor
from src.preprocessing.ocr import extract_text_from_image

app = Flask(__name__)

# Load vectorizer & best model once when app starts
predictor = ThreatPredictor()

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


def allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/login")
def login():
    return render_template("login.html")


@app.route("/register")
def register():
    return render_template("register.html")


@app.route("/api/predict", methods=["POST"])
def predict_threat():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    language = data.get("language")

    if not text:
        return jsonify({"error": "Text is required for threat detection."}), 400

    try:
        result = predictor.predict(text=text, language=language)
        return jsonify({"status": "success", "data": result}), 200
    except Exception as exc:
        return jsonify({"status": "error", "message": str(exc)}), 500


@app.route("/api/predict-image", methods=["POST"])
def predict_image():
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "No screenshot file uploaded."}), 400

    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"status": "error", "message": "Empty filename."}), 400

    if not allowed_file(file.filename):
        return jsonify({
            "status": "error",
            "message": "Unsupported image format. Please upload PNG, JPG, JPEG, or WEBP."
        }), 400

    try:
        image_bytes = file.read()
        ocr_text = extract_text_from_image(image_bytes, lang="mya+eng")

        if not ocr_text:
            return jsonify({
                "status": "success",
                "ocr_text": "",
                "message": "No readable text detected in the screenshot."
            }), 200

        result = predictor.predict(text=ocr_text)
        return jsonify({
            "status": "success",
            "ocr_text": ocr_text,
            "data": result
        }), 200

    except Exception as exc:
        return jsonify({"status": "error", "message": str(exc)}), 500


if __name__ == "__main__":
    app.run(debug=True)