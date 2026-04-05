"""Drug database loader."""
import json
from pathlib import Path

DRUG_DB_PATH = Path(__file__).parent / "drug_database.json"


def load_drugs():
    with open(DRUG_DB_PATH) as f:
        return json.load(f)


def get_drug_by_id(drug_id: str):
    drugs = load_drugs()
    return next((d for d in drugs if d["drug_id"] == drug_id), None)


def search_drugs(query: str):
    drugs = load_drugs()
    q = query.lower()
    return [
        d for d in drugs
        if q in d["name"].lower() or q in d["drug_id"].lower() or q in d["drug_class"].lower()
    ]
