from pathlib import Path

# Project root: .../CyberShield_AI
PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODELS_DIR = PROJECT_ROOT / "models"

LABEL_NAMES = {
    0: "Cyberbullying",
    1: "Harassment",
    2: "Scam",
    3: "Misinformation",
    4: "Safe",
}


def get_label_name(label_id: int) -> str:
    return LABEL_NAMES.get(int(label_id), "Unknown")