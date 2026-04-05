import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, roc_auc_score, precision_score, recall_score, f1_score
import joblib
from pathlib import Path
import json

from utils.feature_engineering import extract_drug_features, encode_patient_features, get_total_features
from utils.model_utils import save_model, load_model, RF_MODEL_PATH, METADATA_PATH

MODEL_VERSION = "1.0.0"


class DrugResponseModel:
    def __init__(self):
        self.rf_model = None
        self.gb_model = None
        self.scaler = None
        self.feature_names = None
        self.n_fp_bits = 2048

    def _compute_metrics(self, X: np.ndarray, y: np.ndarray) -> dict:
        from sklearn.model_selection import cross_val_predict

        # Recompute with a fresh RF for cross-validation
        cv_model = RandomForestClassifier(
            n_estimators=200, max_depth=15, random_state=42, n_jobs=-1,
        )
        y_pred = cross_val_predict(cv_model, X, y, cv=3)
        cv_model.fit(X, y)
        try:
            auc = roc_auc_score(y, cv_model.predict_proba(X), multi_class="ovr", average="macro")
        except Exception:
            auc = 0.0
        return {
            "accuracy": round(float(accuracy_score(y, y_pred)), 4),
            "auc_roc": round(float(auc), 4),
            "precision": round(float(precision_score(y, y_pred, average="macro", zero_division=0)), 4),
            "recall": round(float(recall_score(y, y_pred, average="macro", zero_division=0)), 4),
            "f1_score": round(float(f1_score(y, y_pred, average="macro", zero_division=0)), 4),
        }

    def _build_feature_names(self):
        names = []
        for i in range(self.n_fp_bits):
            names.append(f"morgan_fp_{i}")
        names.extend([
            "mol_weight", "logp", "h_donors", "h_acceptors", "tpsa",
            "rotatable_bonds", "heavy_atoms", "ring_count",
            "aromatic_rings", "fraction_csp3",
            "age", "weight", "gfr", "ast", "alt",
            "cyp2d6", "cyp3a4", "n_comorbidities",
        ])
        self.feature_names = names

    def train(self, X: np.ndarray, y: np.ndarray):
        self._build_feature_names()
        self.scaler = StandardScaler()
        X_scaled = self.scaler.fit_transform(X)

        self.rf_model = RandomForestClassifier(
            n_estimators=200, max_depth=15, min_samples_split=5,
            min_samples_leaf=2, random_state=42, n_jobs=-1,
        )
        self.gb_model = GradientBoostingClassifier(
            n_estimators=150, max_depth=6, learning_rate=0.1,
            min_samples_split=5, random_state=42,
        )

        self.rf_model.fit(X_scaled, y)
        self.gb_model.fit(X_scaled, y)

        metrics = self._compute_metrics(X_scaled, y)

        metadata = {
            "model_version": MODEL_VERSION,
            "n_samples": len(y),
            "n_features": X.shape[1],
            "metrics": metrics,
        }
        save_model((self.rf_model, self.gb_model), self.scaler, metadata)
        return metrics

    def predict(self, drug_smiles: str, patient: dict) -> dict:
        if self.rf_model is None or self.gb_model is None:
            try:
                models, self.scaler, metadata = load_model()
                self.rf_model, self.gb_model = models
                if self.feature_names is None:
                    self._build_feature_names()
            except FileNotFoundError:
                raise RuntimeError("Model not trained. Train the model first.")

        drug_feats = extract_drug_features(drug_smiles)
        patient_feats = encode_patient_features(patient)
        x = np.concatenate([drug_feats, patient_feats]).reshape(1, -1)
        x_scaled = self.scaler.transform(x)

        rf_proba = self.rf_model.predict_proba(x_scaled)[0]
        gb_proba = self.gb_model.predict_proba(x_scaled)[0]

        avg_proba = (rf_proba + gb_proba) / 2.0

        classes = self.rf_model.classes_
        positive_class = max(range(len(classes)), key=lambda i: avg_proba[i])

        response_score = avg_proba[0] * 100 + avg_proba[1] * 66 + avg_proba[2] * 33 + avg_proba[3] * 0
        response_prob = max(0, min(100, response_score))

        category_map = {
            0: "High Response",
            1: "Moderate Response",
            2: "Low Response",
            3: "Non-Responder",
        }
        response_category = category_map.get(positive_class, "Unknown")

        rf_importance = self.rf_model.feature_importances_
        gb_importance = self.gb_model.feature_importances_
        avg_importance = (rf_importance + gb_importance) / 2.0

        top_indices = np.argsort(avg_importance)[::-1][:5]
        feature_importance = []
        for idx in top_indices:
            fname = self.feature_names[idx] if self.feature_names else f"feature_{idx}"
            feature_importance.append({
                "feature": fname,
                "importance": round(float(avg_importance[idx] * 100), 2),
            })

        confidence = float(np.max(avg_proba))
        dosage = self._dosage_recommendation(patient, response_category)
        warnings = self._generate_warnings(patient, response_category)

        return {
            "response_probability": round(response_prob, 1),
            "response_category": response_category,
            "confidence": round(confidence, 3),
            "feature_importance": feature_importance,
            "dosage_recommendation": dosage,
            "warnings": warnings,
            "model_version": MODEL_VERSION,
        }

    def _dosage_recommendation(self, patient: dict, category: str) -> str:
        parts = []
        gfr = patient.get("gfr", 90)
        ast = patient.get("ast", 25)
        alt = patient.get("alt", 30)
        age = patient.get("age", 45)

        if category == "High Response":
            parts.append("Standard dose recommended")
        elif category == "Moderate Response":
            parts.append("Consider dose titration; start low and monitor")
        elif category == "Low Response":
            parts.append("Higher dose or alternative therapy may be needed")
        else:
            parts.append("Drug unlikely effective; consider alternatives")

        if gfr < 60:
            parts.append("Reduce dose - impaired renal function (GFR<60)")
        if ast > 2 * 40 or alt > 2 * 40:
            parts.append("Caution: elevated liver enzymes detected")
        if age > 65:
            parts.append("Geriatric dosing: start with lower dose")
        if patient.get("cyp2d6_variant") == "poor":
            parts.append("CYP2D6 poor metabolizer: may need dose reduction")
        if patient.get("cyp3a4_variant") == "ultra_rapid":
            parts.append("CYP3A4 ultra-rapid metabolizer: may need higher dose")

        return "; ".join(parts)

    def _generate_warnings(self, patient: dict, category: str) -> list[str]:
        warnings = []
        if patient.get("gfr", 90) < 60:
            warnings.append("Monitor renal function closely")
        if patient.get("ast", 25) > 80 or patient.get("alt", 30) > 80:
            warnings.append("Hepatic impairment detected - monitor liver function")
        if patient.get("cyp2d6_variant") == "poor":
            warnings.append("CYP2D6 poor metabolizer - altered drug metabolism expected")
        if patient.get("cyp3a4_variant") == "poor":
            warnings.append("CYP3A4 poor metabolizer - increased drug exposure risk")
        if patient.get("age", 45) > 65:
            warnings.append("Geriatric patient - increased sensitivity to adverse effects")
        if len(patient.get("comorbidities", [])) > 2:
            warnings.append("Multiple comorbidities - increased risk of drug interactions")
        return warnings
