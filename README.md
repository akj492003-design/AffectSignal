# AffectSignal

**Every word carries a signal.**

AffectSignal is a full-stack **Text Emotion Intelligence & Analytics Platform** powered by a pre-trained **TF-IDF + Linear SVM** classical machine learning model.

It classifies text across six emotion categories: **sadness**, **joy**, **love**, **anger**, **fear**, and **surprise**.

## Architecture

- **Frontend (`src/`)**: React, Vite, Tailwind CSS, Recharts, Framer Motion, Lucide React
- **Inference Backend (`backend/`)**: Python, Flask, Flask-CORS, Joblib, Pandas, NumPy, Scikit-learn (`1.6.1`)
- **Bridge / Runtime (`server.ts`)**: Express server on port `3000` that serves the React app and proxies `/api/*` requests to the Flask backend on port `5001` (spawning Flask automatically if not already running).
- **State**: Thread-safe in-memory session analytics only — no database and no authentication. History resets when the backend restarts. Raw user text is not stored in analytics events.

## Quick Start

### 1. Install Frontend Dependencies
```bash
npm install
```

### 2. Install Python Dependencies
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 3. Model Artifact
Place your trained Joblib bundle at:
```
backend/models/emotionscope_best_model.joblib
```
Expected bundle dictionary keys:
- `vectorizer`: fitted `TfidfVectorizer`
- `model`: fitted `LinearSVC`
- `label_mapping`: `{0: "sadness", 1: "joy", 2: "love", 3: "anger", 4: "fear", 5: "surprise"}`
- `selected_model`: model name string (optional)
- `feature_configuration`: dict of feature settings (optional)

> **Important**: The model and vectorizer are loaded read-only at startup and are never fit, modified, or retrained. LinearSVC decision scores are margin distances, not calibrated probabilities, so confidence percentages are intentionally omitted.

### 4. Run the Application

**Integrated mode (recommended — single port `3000`):**
```bash
npm run dev
```

**Separate terminals (optional):**
```bash
# Terminal 1: Flask backend
python3 backend/app.py

# Terminal 2: React frontend (with VITE_API_BASE_URL=http://127.0.0.1:5001/api)
npm run dev
```

## Historical Research Evaluation Files

Model Performance loads verified historical evaluation CSV files from `backend/research_results/`:
- `test_predictions.csv`
- `validation_model_comparison.csv`
- `final_test_classification_report.csv`

These historical research benchmarks are kept strictly separate from live in-memory session analytics.

## REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service and model readiness |
| `GET` | `/api/model/info` | Safe public model metadata |
| `GET` | `/api/model/performance` | Verified historical evaluation report |
| `POST` | `/api/predict` | Single text classification (`{ "text": "..." }`) |
| `POST` | `/api/predict/bulk` | Bulk CSV upload (`multipart/form-data`) or JSON `{ "texts": [...] }` |
| `GET` | `/api/analytics/summary` | Live session KPI counters |
| `GET` | `/api/analytics/distribution` | Counts & percentages across all 6 emotions |
| `GET` | `/api/analytics/timeline` | Timestamped activity buckets |
| `GET` | `/api/history` | Recent in-memory session events (no raw text) |
| `POST` | `/api/history/clear` | Clear in-memory session analytics & history |

## Production Build
```bash
npm run build
NODE_ENV=production npm start
```
