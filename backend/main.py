import sys
import os
import subprocess
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Add backend root to path so imports work
backend_dir = Path(__file__).parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from models.database import init_db, SessionLocal
from models.schemas import ModelMetrics
from routes import predict, drugs, history
from utils.model_utils import RF_MODEL_PATH, METADATA_PATH


def train_model_if_needed():
    if not RF_MODEL_PATH.exists():
        print("No trained model found. Training model now...")
        sys.path.insert(0, str(backend_dir))
        from data.sample_data import generate_dataset
        records = generate_dataset(600)
        import numpy as np
        from models.ml_model import DrugResponseModel
        X = np.array([r["features"] for r in records])
        y = np.array([r["label"] for r in records])
        model = DrugResponseModel()
        metrics = model.train(X, y)
        print(f"Model trained. Metrics: {metrics}")
    else:
        print("Trained model found. Skipping training.")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    train_model_if_needed()
    yield


app = FastAPI(
    title="Drug Response Prediction API",
    description="AI-powered drug response prediction based on molecular structure and patient data",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(predict.router)
app.include_router(drugs.router)
app.include_router(history.router)


@app.get("/api/health")
def health_check():
    model_exists = RF_MODEL_PATH.exists()
    return {
        "status": "healthy",
        "model_trained": model_exists,
        "version": "1.0.0",
    }


@app.get("/api/model/metrics", response_model=ModelMetrics)
def get_model_metrics():
    import joblib
    if not METADATA_PATH.exists():
        return {"accuracy": 0, "auc_roc": 0, "precision": 0, "recall": 0, "f1_score": 0, "n_samples": 0, "model_version": "0.0.0"}
    metadata = joblib.load(METADATA_PATH)
    metrics = metadata.get("metrics", {})
    return {
        "accuracy": metrics.get("accuracy", 0),
        "auc_roc": metrics.get("auc_roc", 0),
        "precision": metrics.get("precision", 0),
        "recall": metrics.get("recall", 0),
        "f1_score": metrics.get("f1_score", 0),
        "n_samples": metadata.get("n_samples", 0),
        "model_version": metadata.get("model_version", "0.0.0"),
    }
