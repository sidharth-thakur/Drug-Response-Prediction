from fastapi import APIRouter, HTTPException
from data import load_drugs, get_drug_by_id, search_drugs

router = APIRouter(prefix="/api/drugs", tags=["drugs"])


@router.get("/")
def list_drugs():
    return load_drugs()


@router.get("/{drug_id}")
def get_drug(drug_id: str):
    drug = get_drug_by_id(drug_id)
    if drug is None:
        raise HTTPException(status_code=404, detail="Drug not found")
    return drug


@router.post("/search")
def search(query: str):
    results = search_drugs(query)
    return results
