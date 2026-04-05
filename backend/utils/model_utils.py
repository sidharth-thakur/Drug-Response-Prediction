import joblib
from pathlib import Path

MODEL_DIR = Path(__file__).parent.parent / "data" / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

RF_MODEL_PATH = MODEL_DIR / "random_forest.joblib"
GB_MODEL_PATH = MODEL_DIR / "gradient_boosting.joblib"
SCALER_PATH = MODEL_DIR / "feature_scaler.joblib"
METADATA_PATH = MODEL_DIR / "model_metadata.json"


def save_model(model, scaler, metadata: dict):
    joblib.dump(model, RF_MODEL_PATH)
    scaler_path = str(RF_MODEL_PATH).replace("random_forest", "feature_scaler")
    joblib.dump(scaler, scaler_path)
    joblib.dump(metadata, METADATA_PATH)


def load_model():
    model = joblib.load(RF_MODEL_PATH)
    scaler_path = str(RF_MODEL_PATH).replace("random_forest", "feature_scaler")
    scaler = joblib.load(scaler_path)
    metadata = {}
    if METADATA_PATH.exists():
        metadata = joblib.load(METADATA_PATH)
    return model, scaler, metadata
