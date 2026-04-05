from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, JSON, Text
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime, timezone
import os

DATABASE_URL = "sqlite:///./drug_response.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class PredictionHistory(Base):
    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    drug_id = Column(String, nullable=False)
    drug_name = Column(String, nullable=False)
    patient_age = Column(Integer, nullable=False)
    patient_weight = Column(Float, nullable=False)
    gfr = Column(Float, nullable=False)
    ast = Column(Float, nullable=False)
    alt = Column(Float, nullable=False)
    cyp2d6_variant = Column(String, nullable=False)
    cyp3a4_variant = Column(String, nullable=False)
    comorbidities = Column(JSON, nullable=True)
    response_probability = Column(Float, nullable=False)
    response_category = Column(String, nullable=False)
    confidence = Column(Float, nullable=False)
    dosage_recommendation = Column(String, nullable=True)
    warnings = Column(JSON, nullable=True)
    feature_importance = Column(JSON, nullable=True)
    model_version = Column(String, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    Base.metadata.create_all(bind=engine)
