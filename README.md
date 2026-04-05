# Drug Response Prediction API

## Backend

### Setup

1. Install dependencies:
```bash
pip install -r backend/requirements.txt
```

2. Run the server (auto-trains model on first startup):
```bash
cd backend
python -m uvicorn main:app --reload
```

API will be available at http://localhost:8000. Swagger docs at http://localhost:8000/docs.

### Retraining the Model

The model auto-trains on first run. To retrain:

```bash
cd backend
python data/sample_data.py
```

## Frontend

### Setup

```bash
cd frontend
npm install
npm run dev
```

App runs at http://localhost:5173.

## Docker

```bash
docker-compose up --build
```

## Sample API Calls

### Health Check
```bash
curl http://localhost:8000/api/health
```

### List Drugs
```bash
curl http://localhost:8000/api/drugs
```

### Predict
```bash
curl -X POST http://localhost:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "drug_id": "aspirin",
    "patient": {
      "age": 45,
      "weight": 70,
      "gfr": 90,
      "ast": 25,
      "alt": 30,
      "cyp2d6_variant": "normal",
      "cyp3a4_variant": "normal",
      "comorbidities": ["hypertension"]
    }
  }'
```

### Get Drug
```bash
curl http://localhost:8000/api/drugs/aspirin
```

### Search Drugs
```bash
curl -X POST "http://localhost:8000/api/drugs/search?query=statin"
```

### Model Metrics
```bash
curl http://localhost:8000/api/model/metrics
```
