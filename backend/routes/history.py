from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc
from models.database import get_db, PredictionHistory

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("/")
def get_history(limit: int = 50, drug: str = None, category: str = None, db: Session = Depends(get_db)):
    query = db.query(PredictionHistory)
    if drug:
        query = query.filter(PredictionHistory.drug_name.ilike(f"%{drug}%"))
    if category:
        query = query.filter(PredictionHistory.response_category == category)
    entries = query.order_by(desc(PredictionHistory.created_at)).limit(limit).all()
    return [
        {
            "id": e.id,
            "drug_name": e.drug_name,
            "response_probability": e.response_probability,
            "response_category": e.response_category,
            "confidence": e.confidence,
            "dosage_recommendation": e.dosage_recommendation,
            "created_at": e.created_at.isoformat() if e.created_at else None,
        }
        for e in entries
    ]
