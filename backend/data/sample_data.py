"""
Generate synthetic patient-drug response training data.
Creates 500+ records with realistic pharmacogenomic effects.
"""
import numpy as np
import json
from pathlib import Path
import os

DRUG_DB_PATH = Path(__file__).parent / "drug_database.json"


def load_drugs():
    with open(DRUG_DB_PATH) as f:
        return json.load(f)


def generate_patient():
    comorbidities_list = [
        "hypertension", "diabetes", "obesity", "asthma",
        "chronic_kidney_disease", "liver_disease", "heart_failure",
        "depression", "anxiety", "hyperthyroidism",
    ]
    np.random.seed(None)
    age = np.random.randint(18, 85)
    weight = round(np.random.normal(75, 15), 1)
    weight = max(40, min(180, weight))
    gfr = round(np.random.normal(90, 20), 1)
    gfr = max(15, min(180, gfr))
    ast = round(max(5, np.random.normal(25, 15)), 1)
    alt = round(max(5, np.random.normal(30, 18)), 1)
    cyp2d6 = np.random.choice(["normal", "poor", "ultra_rapid"], p=[0.7, 0.15, 0.15])
    cyp3a4 = np.random.choice(["normal", "poor", "ultra_rapid"], p=[0.75, 0.1, 0.15])
    n_comorbidities = np.random.poisson(1.5)
    comorbidities = list(np.random.choice(comorbidities_list, size=min(n_comorbidities, 4), replace=False))

    return {
        "age": age,
        "weight": weight,
        "gfr": gfr,
        "ast": ast,
        "alt": alt,
        "cyp2d6_variant": cyp2d6,
        "cyp3a4_variant": cyp3a4,
        "comorbidities": comorbidities,
    }


def simulate_response(drug_id: str, patient: dict) -> int:
    score = 50.0

    # Age effects
    if patient["age"] > 65:
        score -= 8
    elif patient["age"] < 30:
        score += 5

    # Kidney function
    if patient["gfr"] < 60:
        score -= 15
        if drug_id in ["metformin", "warfarin"]:
            score -= 20
    elif patient["gfr"] > 100:
        score += 5

    # Liver function
    if patient["ast"] > 40 or patient["alt"] > 40:
        score -= 10
        if drug_id in ["atorvastatin", "omeprazole", "sertraline"]:
            score -= 15

    # CYP effects (pharmacogenomics)
    if patient["cyp2d6_variant"] == "poor":
        if drug_id in ["metoprolol", "sertraline"]:
            score -= 20
        else:
            score -= 5
    elif patient["cyp2d6_variant"] == "ultra_rapid":
        if drug_id in ["metoprolol", "sertraline"]:
            score -= 10

    if patient["cyp3a4_variant"] == "poor":
        if drug_id in ["atorvastatin", "omeprazole"]:
            score -= 20
        else:
            score -= 5
    elif patient["cyp3a4_variant"] == "ultra_rapid":
        if drug_id in ["atorvastatin", "sertraline"]:
            score -= 10

    # Comorbidity effects
    for c in patient["comorbidities"]:
        if c == "chronic_kidney_disease" and drug_id == "metformin":
            score -= 18
        if c == "liver_disease" and drug_id in ["atorvastatin", "omeprazole"]:
            score -= 12
        if c == "heart_failure" and drug_id == "metoprolol":
            score -= 8
        if c == "hypertension":
            if drug_id == "lisinopril":
                score += 10
        if c == "depression" and drug_id == "sertraline":
            score += 10
        if c == "diabetes" and drug_id == "metformin":
            score += 15

    # Drug-specific baselines
    baselines = {
        "aspirin": 65, "ibuprofen": 60, "metformin": 70,
        "atorvastatin": 68, "lisinopril": 66, "warfarin": 55,
        "metoprolol": 63, "omeprazole": 67, "sertraline": 58,
        "amoxicillin": 72,
    }
    score += baselines.get(drug_id, 60) - 60

    # Random noise
    score += np.random.normal(0, 8)

    # Clamp
    score = max(5, min(95, score))

    # Map to 4 classes
    if score >= 70:
        return 0  # High Response
    elif score >= 55:
        return 1  # Moderate Response
    elif score >= 40:
        return 2  # Low Response
    else:
        return 3  # Non-Responder


def generate_dataset(n_samples: int = 600):
    from utils.feature_engineering import extract_drug_features, encode_patient_features

    drugs = load_drugs()
    records = []

    np.random.seed(42)

    for i in range(n_samples):
        drug = np.random.choice(drugs)
        patient = generate_patient()

        label = simulate_response(drug["drug_id"], patient)

        drug_feats = extract_drug_features(drug["smiles"])
        patient_feats = encode_patient_features(patient)
        x = np.concatenate([drug_feats, patient_feats])

        records.append({
            "features": x.tolist(),
            "label": label,
        })

    return records


if __name__ == "__main__":
    print("Generating synthetic training data...")
    records = generate_dataset(600)

    from models.ml_model import DrugResponseModel
    X = np.array([r["features"] for r in records])
    y = np.array([r["label"] for r in records])

    model = DrugResponseModel()
    metrics = model.train(X, y)

    print(f"Dataset: {len(records)} samples")
    print(f"Features: {X.shape[1]}")
    print(f"Class distribution: ")
    for cls, name in enumerate(["High Response", "Moderate Response", "Low Response", "Non-Responder"]):
        count = np.sum(y == cls)
        print(f"  {name}: {count} ({count/len(y)*100:.1f}%)")
    print(f"\nModel Metrics:")
    for k, v in metrics.items():
        print(f"  {k}: {v}")
    print("\nModel trained and saved successfully.")
