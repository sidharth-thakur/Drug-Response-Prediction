from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from models.database import get_db, PredictionHistory
from models.schemas import PredictionRequest, PredictionResponse
from models.ml_model import DrugResponseModel
from data import load_drugs
from rdkit import Chem

router = APIRouter(prefix="/api/predict", tags=["prediction"])

_model_cache = {"instance": None}


def get_model():
    if _model_cache["instance"] is None:
        _model_cache["instance"] = DrugResponseModel()
    return _model_cache["instance"]


@router.post("/", response_model=PredictionResponse)
def predict(request: PredictionRequest, db: Session = Depends(get_db)):
    drug_id = request.drug_id.lower()
    drugs = load_drugs()
    drug_info = next((d for d in drugs if d["drug_id"] == drug_id), None)
    if drug_info is None:
        raise HTTPException(status_code=404, detail=f"Drug '{drug_id}' not found")

    try:
        mol = Chem.MolFromSmiles(drug_info["smiles"])
        if mol is None:
            raise ValueError("Invalid SMILES string")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Invalid molecular structure: {str(e)}")

    patient = request.patient.model_dump()

    try:
        model = get_model()
        result = model.predict(drug_info["smiles"], patient)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))

    result["drug_name"] = drug_info["name"]

    entry = PredictionHistory(
        drug_id=drug_id,
        drug_name=drug_info["name"],
        patient_age=patient["age"],
        patient_weight=patient["weight"],
        gfr=patient["gfr"],
        ast=patient["ast"],
        alt=patient["alt"],
        cyp2d6_variant=patient["cyp2d6_variant"],
        cyp3a4_variant=patient["cyp3a4_variant"],
        comorbidities=patient["comorbidities"],
        response_probability=result["response_probability"],
        response_category=result["response_category"],
        confidence=result["confidence"],
        dosage_recommendation=result["dosage_recommendation"],
        warnings=result["warnings"],
        feature_importance=result["feature_importance"],
        model_version=result["model_version"],
    )
    db.add(entry)
    db.commit()

    return result
