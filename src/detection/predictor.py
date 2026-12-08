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
        lang = (language or detect_language(text)).lower().strip()
        cleaned = clean_text_value(text, language=lang)
        features = self.vectorizer.transform([cleaned])
        pred_id = int(self.model.predict(features)[0])

        result = {
            "raw_text": text,
            "cleaned_text": cleaned,
            "language": lang,
            "label_id": pred_id,
            "category": get_label_name(pred_id),
        }

        if hasattr(self.model, "predict_proba"):
            probs = self.model.predict_proba(features)[0]
            result["confidence"] = round(float(max(probs)), 4)
        elif hasattr(self.model, "decision_function"):
            scores = self.model.decision_function(features)[0]
            if hasattr(scores, "__iter__"):
                result["score"] = round(float(max(scores)), 4)
            else:
                result["score"] = round(float(scores), 4)

        return result