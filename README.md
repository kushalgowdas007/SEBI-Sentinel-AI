# SEBI Sentinel AI

SEBI Sentinel AI is a demo-ready cybersecurity prototype for detecting phishing URLs, phishing emails, and fake investment advertisements. It combines deterministic fraud signals, AI-ready service classes, EasyOCR extraction, Gemini-powered explainability when available, and safe mock fallbacks for offline hackathon demos.

## Architecture

- `backend/`: FastAPI services, scan endpoints, SQLite report persistence, AI service layer, OCR, risk scoring, and explainability.
- `frontend/`: React, React Router, TailwindCSS, Axios, Recharts, enterprise dashboard UI, scan workflows, reports, settings, and demo mode.
- `ai_models/`: Optional model artifact locations. Empty or unavailable models automatically fall back to realistic mock predictions.

## Installation

```bash
cd SEBI-Sentinel-AI

cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt

cd ..\frontend
npm install
```

## Environment Variables

Create `backend/.env`:

```env
APP_NAME=SEBI Sentinel AI
APP_VERSION=0.1.0
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
DATABASE_URL=sqlite:///./sebi_sentinel.db
GEMINI_API_KEY=
GEMINI_MODEL=gemini-1.5-flash
```

Gemini is optional. If `GEMINI_API_KEY` is missing or the API is unavailable, the backend generates professional fallback explanations.

## Running Backend

```bash
cd backend
venv\Scripts\activate
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend health check:

```bash
curl http://127.0.0.1:8000/health
```

## Running Frontend

```bash
cd frontend
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

If the backend is running on a different port, create `frontend/.env` and set:

```env
VITE_API_BASE_URL=http://127.0.0.1:8001
```

You can also update the API Base URL from the Settings screen. Restart the frontend after changing `.env`.

## Demo Credentials

```text
analyst@sebi.local
sentinel-demo
```

The login page is a prototype analyst entry screen and does not require a backend auth service.

## Demo Workflow

1. Open the dashboard.
2. Click `Load demo data`.
3. Review Total Scans, Threats Blocked, Safe Scans, Risk Gauge, Timeline, Pie Chart, Live Alerts, Recent Reports, and Threat Categories.
4. Open URL Scanner and scan a suspicious sample.
5. Open Email Scanner and scan a phishing email sample.
6. Open Upload or Image Scanner and scan a fake investment advertisement sample.
7. Review the Explainable AI panel after each scan.
8. Open Reports and download a printable HTML incident report.
9. Use Settings to enable Demo Mode for fully offline operation.

## API Endpoints

- `POST /scan/url`
- `POST /scan/email`
- `POST /scan/image`
- `GET /dashboard`
- `GET /reports`
- `GET /health`

## Demo Mode

Demo Mode is designed for live judging:

- Uses built-in sample data.
- Generates instant AI-style scan results.
- Does not require internet access.
- Does not require Gemini API keys.
- Keeps dashboard, reports, analytics, and scan workflows functional if the backend is unavailable.

## Verification Checklist

```bash
cd backend
python -m compileall app

cd ..\frontend
npm run build
```

Manual checks:

- Dashboard renders without console errors.
- Demo data loads in one click.
- URL, email, and image scans complete.
- Loading indicators and toast notifications appear.
- Explainable AI panel displays summary, reason, risk, confidence, and recommendation.
- Reports filter correctly and download as printable HTML.
- Analytics charts render responsively.
- Settings toggles Demo Mode.
- Unknown routes show the 404 page.
