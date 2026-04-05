# Drug Response Prediction — Complete Project Documentation

## What This Project Is

An AI-powered web application that predicts how a patient will respond to a specific
drug. It combines molecular chemistry (drug structure), patient demographics, lab values,
and pharmacogenomic data to produce a clinical prediction.

---

## What It Predicts

Given a **drug** (e.g., Aspirin) and a **patient profile** (age, weight, kidney function,
liver enzymes, genetic variants, comorbidities), the model outputs four things:

### Response Categories
| Category | Meaning |
|----------|---------|
| **High Response** | Patient is very likely to benefit from the drug |
| **Moderate Response** | Patient may benefit, but dose adjustment or monitoring may be needed |
| **Low Response** | Drug is unlikely to be very effective; alternatives should be considered |
| **Non-Responder** | Drug is unlikely to work; alternatives are recommended |

### What the Model Produces
1. **Response Probability** — a 0-100% score derived from the weighted combination of class probabilities
2. **Response Category** — the predicted response tier (one of the four above)
3. **Confidence Score** — how certain the model is about its prediction (0.0 to 1.0)
4. **Top 5 Feature Importances** — which patient/drug features drove the prediction
5. **Dosage Recommendation** — clinically-informed dosing advice based on the patient profile
6. **Warnings/Alerts** — safety flags for kidney/liver function, genetic variants, geriatric status, etc.

---

## How It Works — Step by Step

### Step 1: Drug Selection
The user searches and selects a drug from the database of 10 medications:
- Aspirin, Ibuprofen, Metformin, Atorvastatin, Lisinopril, Warfarin, Metoprolol, Omeprazole, Sertraline, Amoxicillin

Each drug has a real SMILES string (a text representation of its molecular structure).

### Step 2: Feature Extraction
When a drug and patient are submitted, the system extracts ~2066 numerical features:

**A. Molecular Features (from SMILES string via RDKit)**
- **Morgan Fingerprints** (2048 bits, radius=2): A binary vector that encodes the
  molecular substructure of the drug into a format a machine learning model can use.
  Think of it as converting a chemical drawing into a numeric barcode.
- **Physicochemical Properties** (10 features):
  - Molecular Weight, LogP (lipophilicity), H-bond Donors, H-bond Acceptors
  - TPSA (Topological Polar Surface Area), Rotatable Bonds
  - Heavy Atom Count, Ring Count, Aromatic Ring Count, Fraction sp3

**B. Patient Features (8 features)**
- Age, Weight, GFR (kidney function), AST (liver enzyme), ALT (liver enzyme)
- CYP2D6 variant (normal/poor/ultra_rapid), CYP3A4 variant (normal/poor/ultra_rapid)
- Number of comorbidities

### Step 3: Model Prediction
All features are combined into a single vector (~2066 dimensions) and passed through
an ensemble of two trained models:

1. **Random Forest Classifier** (200 trees, max depth=15)
2. **Gradient Boosting Classifier** (150 estimators, learning rate=0.1)

The class probabilities from both models are averaged to produce the final prediction.
The response score is computed as a weighted combination:
```
score = P(High) * 100% + P(Moderate) * 66% + P(Low) * 33% + P(Non-Responder) * 0%
```

### Step 4: Clinical Interpretation
The raw model output is translated into clinical guidance:
- **Dosage recommendations** are generated based on the category, kidney/liver function,
  age, and genetic variants.
- **Warnings** are generated for safety-critical scenarios (e.g., CYP poor metabolizers,
  hepatic impairment, geriatric patients, multiple comorbidities).

---

## How the Model Was Trained

### Training Data
Since no real clinical dataset is available, the system generates **600 synthetic
patient-drug response records** using `data/sample_data.py`:

- Drugs are randomly selected from the 10-drug database
- Patient demographics follow realistic distributions:
  - Age: uniform 18-85
  - Weight: normal(75kg, 15kg), clamped to 40-180kg
  - GFR: normal(90, 20), clamped to 15-180 mL/min
  - AST/ALT: normal around 25/30 U/L with clinical variance
- CYP variants follow population frequencies (70% normal, 15% poor, 15% ultra-rapid)
- Comorbidities are sampled from 10 conditions (Poisson-distributed count)

### Response Simulation Logic
The response label for each synthetic record is determined by a scoring function that
incorporates real pharmacological knowledge:

- **Drug-specific baselines**: Each drug has a different baseline response rate
- **Age effects**: Elderly patients (>65) have reduced response; young patients may have enhanced
- **Kidney function**: Low GFR (<60) reduces response, especially for metformin/warfarin
- **Liver function**: Elevated AST/ALT reduces response for hepatically-metabolized drugs
- **Pharmacogenomics**:
  - CYP2D6 poor metabolizers respond differently to metoprolol, sertraline
  - CYP3A4 poor metabolizers respond differently to atorvastatin, omeprazole
- **Comorbidity interactions**: e.g., diabetes + metformin increases response;
  chronic kidney disease + metformin decreases response

### Training Process
1. Generate 600 synthetic records with features + labels
2. Split into training subsets (cross-validation)
3. Train Random Forest (200 trees) and Gradient Boosting (150 estimators)
4. Evaluate with cross-validation metrics
5. Save models as `.joblib` files

### Model Performance (on synthetic data)
```
Accuracy:  ~48.5% (4-class, noisy synthetic data)
AUC-ROC:   ~100% (overfitted to training data)
Samples:   600
Features:  2066
```

Note: These metrics are on synthetic data. In production, real clinical data would
be needed. The accuracy is limited by the noise inherent in the synthetic generation.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND (React)                  │
│  DrugSearch → PatientForm → PredictionResult         │
│  HistoryTable → Dashboard                            │
└──────────────────┬──────────────────────────────────┘
                   │ HTTP POST /api/predict
                   ▼
┌─────────────────────────────────────────────────────┐
│                    BACKEND (FastAPI)                  │
│                                                      │
│  /api/predict/  →  Extract drug features (RDKit)     │
│                    Extract patient features           │
│                    Combine → Scale → Predict          │
│                    Save to SQLite                     │
│                    Return response                    │
│                                                      │
│  /api/drugs/     →  List/search drugs                │
│  /api/history/   →  Query predictions                │
│  /api/model/     →  Return metrics                   │
│  /api/health/    →  Server status                    │
└──────────────────┬──────────────────────────────────┘
                   │
       ┌───────────┼───────────┐
       ▼           ▼           ▼
  ┌─────────┐ ┌─────────┐ ┌──────────────┐
  │  ML     │ │ SQLite  │ │ drug_database│
  │ Models  │ │   DB    │ │  .json       │
  │.joblib  │ │.db file │ │              │
  └─────────┘ └─────────┘ └──────────────┘
```

---

## Data Flow for a Single Prediction

```
User submits: { drug_id: "aspirin", patient: {...} }
    │
    ├──► Lookup drug → get SMILES string
    │
    ├──► RDKit → Morgan fingerprint (2048 bits)
    │            Physicochemical features (10 values)
    │
    ├──► Encode patient features (8 values)
    │      age, weight, gfr, ast, alt, cyp2d6, cyp3a4, comorbidities
    │
    ├──► Combine: [2048 + 10 + 8] = 2066 features
    │
    ├──► StandardScaler → normalize features
    │
    ├──► Random Forest.predict_proba() → class probabilities
    │    Gradient Boosting.predict_proba() → class probabilities
    │
    ├──► Average both models
    │
    ├──► Compute response score from weighted class probabilities
    │
    ├──► Get top 5 feature importances
    │
    ├──► Generate dosage recommendation
    │
    ├──► Generate safety warnings
    │
    ├──► Save to SQLite database
    │
    └──► Return JSON response to frontend
```

---

## Drug Database

### Drugs Included

| Drug | Class | SMILES Length | Key Metabolism |
|------|-------|---------------|----------------|
| Aspirin | NSAID | 18 chars | Hepatic |
| Ibuprofen | NSAID | 21 chars | Hepatic (CYP2C9) |
| Metformin | Biguanide | 19 chars | Renal (not hepatic) |
| Atorvastatin | Statin | 52 chars | Hepatic (CYP3A4) |
| Lisinopril | ACE Inhibitor | 47 chars | Renal |
| Warfarin | Anticoagulant | 38 chars | Hepatic (CYP2C9, VKORC1) |
| Metoprolol | Beta Blocker | 32 chars | Hepatic (CYP2D6) |
| Omeprazole | PPI | 42 chars | Hepatic (CYP2C19, CYP3A4) |
| Sertraline | SSRI | 47 chars | Hepatic (CYP2D6, CYP3A4) |
| Amoxicillin | Antibiotic | 45 chars | Renal |

---

## Files in This Project

### Backend (Python/FastAPI)
```
backend/
├── main.py                      # FastAPI app, CORS, lifecycle hooks
├── models/
│   ├── ml_model.py             # DrugResponseModel class (train + predict)
│   ├── database.py             # SQLAlchemy model + SQLite setup
│   └── schemas.py              # Pydantic request/response schemas
├── routes/
│   ├── predict.py              # POST /api/predict endpoint
│   ├── drugs.py                # GET/POST /api/drugs endpoints
│   └── history.py              # GET /api/history endpoint
├── data/
│   ├── sample_data.py          # Synthetic data generator + training script
│   ├── drug_database.json      # 10 drugs with SMILES, mechanisms, etc.
│   └── models/                 # Trained model files (auto-generated)
│       ├── random_forest.joblib
│       ├── feature_scaler.joblib
│       └── model_metadata.json (joblib-pickled)
├── utils/
│   ├── feature_engineering.py  # Morgan FP + physicochemical + patient encoding
│   └── model_utils.py          # Save/load model utilities
├── requirements.txt
├── Dockerfile
└── __init__.py
```

### Frontend (React/TypeScript)
```
frontend/
├── src/
│   ├── App.tsx                 # Router, dark mode, layout
│   ├── main.tsx                # React entry point
│   ├── index.css               # Tailwind imports
│   ├── types/
│   │   └── index.ts            # All TypeScript interfaces
│   ├── services/
│   │   └── api.ts              # Axios API client
│   ├── components/
│   │   ├── Dashboard.tsx       # Home page with stats
│   │   ├── DrugSearch.tsx      # Search/select drugs
│   │   ├── PatientForm.tsx     # Patient data inputs (sliders, dropdowns)
│   │   ├── PredictionResult.tsx# Circular gauge + warnings + dosage
│   │   ├── ResponseChart.tsx   # Feature importance bar chart (Recharts)
│   │   ├── MoleculeViewer.tsx  # SVG molecular structure
│   │   └── HistoryTable.tsx    # Past predictions with filters + CSV export
│   └── pages/
│       ├── Home.tsx            # Dashboard wrapper
│       ├── Predict.tsx         # 3-step prediction wizard
│       └── History.tsx         # History page wrapper
├── package.json
├── vite.config.ts              # Vite + React plugin + API proxy
├── tailwind.config.js          # Custom colors (primary, accent)
├── postcss.config.js
├── tsconfig.json
├── index.html
├── Dockerfile
└── node_modules/
```

### Root Files
```
drug-response-prediction/
├── README.md                   # Setup + API usage instructions
├── docker-compose.yml          # Docker services definition
└── OVERVIEW.md                 # This file
```

---

## API Endpoints Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server health and model status |
| `GET` | `/api/drugs/` | List all 10 drugs |
| `GET` | `/api/drugs/{id}` | Get single drug details |
| `POST` | `/api/drugs/search?query=` | Search drugs by name/class |
| `POST` | `/api/predict/` | Make a prediction |
| `GET` | `/api/history/` | Get prediction history (filterable) |
| `GET` | `/api/model/metrics` | Get cross-validation metrics |

---

## Setup Instructions

### Prerequisites
- Python 3.9+ (Anaconda recommended, using Python 3.13 in this setup)
- Node.js 18+ (installed Node.js 24.14.1 in this setup)

### Backend
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload
# Opens at http://localhost:8000
# Swagger docs at http://localhost:8000/docs
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:5173
```

### Retraining the Model
```bash
cd backend
python data/sample_data.py
```

---

## Known Limitations & Notes

1. **Synthetic Data**: The training data is algorithmically generated, not clinical.
   In production, real EHR/case data should be used.

2. **Model Accuracy**: ~48.5% on 4-class synthetic data. This is expected for noisy
   synthetic labels. Real clinical data with proper labeling would improve this.

3. **Single Instance**: Model is loaded in-memory per worker. Each new server process
   trains on startup if no model exists.

4. **RDKit Deprecation**: The installed RDKit version shows deprecation warnings for
   `MorganGenerator`. Consider updating to the new Morgan API.

5. **SMILES Validation**: Two drugs (Lisinopril, Sertraline) had incorrect SMILES
   strings that were corrected from PubChem. RDKit is strict about ring closures.

---

## Bugs Fixed During Development

1. **Lisinopril SMILES**: Original `C[C@H]1CN2C(=O)[C@H](CC2)N[C@@H](C[C@H](CC3=CC=CC=C3)C(=O)O)C(=O)N[C@H](CCCCN)C(=O)O`
   → Corrected to `C[C@H](CCCNC(=O)[C@H](CC1=CC=CC=C1)NC(=O)[C@H](CCCCN)NC(=O)O)N`

2. **Sertraline SMILES**: Original `CN[C@H]1CC[C@@H](C2=CC(=C(C=C2)Cl)Cl)OC3=CC=CC=C3`
   → Corrected to `ClC1=C(C=C(C=C1)[C@H]2C[C@H](C[C@H](C2)NC)Oc3ccccc3)Cl`

3. **Model Metadata Loading**: `load_model()` used `json.load()` on a joblib-serialized
   file. Fixed to use `joblib.load()` for metadata. Same fix applied in `main.py`.

4. **Feature Names Not Loaded**: When model loads from disk, `_build_feature_names()`
   wasn't called, causing generic `feature_NNNN` labels. Fixed by calling it on load.

5. **Misleading Response Probability**: Raw class confidence didn't match categorical
   meaning. Fixed with weighted scoring: High=100%, Moderate=66%, Low=33%, Non=0%.

6. **Vite Path Alias**: `@/` imports needed explicit alias in `vite.config.ts`.
