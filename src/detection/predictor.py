import pickle
from pathlib import Path

from src.preprocessing.cleaner import clean_text_value, detect_language
from src.utils.labels import MODELS_DIR, get_label_name


class ThreatPredictor:
    def __init__(
        self,
        model_path: Path | None = None,
        vectorizer_path: Path | None = None,
    ) -> None:
        self.model_path = (
            Path(model_path) if model_path else MODELS_DIR / "best_model.pkl"
        )
        self.vectorizer_path = (
            Path(vectorizer_path)
            if vectorizer_path
            else MODELS_DIR / "tfidf_vectorizer.pkl"
        )

        with open(self.vectorizer_path, "rb") as vec_file:
            self.vectorizer = pickle.load(vec_file)

        with open(self.model_path, "rb") as model_file:
            self.model = pickle.load(model_file)

    def predict(self, text: str, language: str | None = None) -> dict:
        raw_text = text if isinstance(text, str) else ""
        lang = (language or detect_language(raw_text)).lower().strip()
        cleaned = clean_text_value(raw_text, language=lang)

        if not cleaned:
            return {
                "raw_text": raw_text,
                "cleaned_text": "",
                "language": lang,
                "label_id": None,
                "category": "unknown",
                "is_threat": False,
                "confidence": 0.0,
            }

        features = self.vectorizer.transform([cleaned])
        pred_id = int(self.model.predict(features)[0])
        category = get_label_name(pred_id)
        is_threat = category.lower() not in {"safe", "normal", "none", "unknown"}

        result = {
            "raw_text": raw_text,
            "cleaned_text": cleaned,
            "language": lang,
            "label_id": pred_id,
            "category": category,
            "is_threat": is_threat,
            "confidence": None,
        }

        if hasattr(self.model, "predict_proba"):
            probs = self.model.predict_proba(features)[0]
            result["confidence"] = round(float(max(probs)), 4)
        elif hasattr(self.model, "decision_function"):
            scores = self.model.decision_function(features)[0]
            score_val = float(max(scores)) if hasattr(scores, "__iter__") else float(scores)
            result["confidence"] = round(score_val, 4)

        return result


_predictor_instance: ThreatPredictor | None = None


def get_predictor() -> ThreatPredictor:
    global _predictor_instance
    if _predictor_instance is None:
        _predictor_instance = ThreatPredictor()
    return _predictor_instance