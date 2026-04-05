from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class PatientData(BaseModel):
    age: int = Field(ge=18, le=120, description="Patient age in years")
    weight: float = Field(ge=30, le=300, description="Patient weight in kg")
    gfr: float = Field(ge=10, le=200, description="Glomerular filtration rate (mL/min)")
    ast: float = Field(ge=0, le=500, description="AST liver enzyme (U/L)")
    alt: float = Field(ge=0, le=500, description="ALT liver enzyme (U/L)")
    cyp2d6_variant: str = Field(
        pattern="^(normal|poor|ultra_rapid)$",
        description="CYP2D6 genetic variant"
    )
    cyp3a4_variant: str = Field(
        pattern="^(normal|poor|ultra_rapid)$",
        description="CYP3A4 genetic variant"
    )
    comorbidities: list[str] = Field(default=[], description="List of comorbidities")


class PredictionRequest(BaseModel):
    drug_id: str = Field(min_length=1, description="Drug identifier")
    patient: PatientData


class PredictionResponse(BaseModel):
    drug_name: str
    response_probability: float
    response_category: str
    confidence: float
    feature_importance: list[dict]
    dosage_recommendation: str
    warnings: list[str]
    model_version: str


class DrugInfo(BaseModel):
    drug_id: str
    name: str
    smiles: str
    drug_class: str
    mechanism: str
    side_effects: list[str]
    contraindications: list[str]
    dosage_range: str


class HistoryEntry(BaseModel):
    id: int
    drug_name: str
    response_probability: float
    response_category: str
    confidence: float
    dosage_recommendation: str
    created_at: Optional[datetime] = None


class ModelMetrics(BaseModel):
    accuracy: float
    auc_roc: float
    precision: float
    recall: float
    f1_score: float
    n_samples: int
    model_version: str
