# CyberSentinel AI - Community Cyber Security Intelligence Platform

**CyberSentinel AI** is a real-time, community-powered cyber threat intelligence platform developed for the IEEE Hackathon. It enables security analysts and community members to submit, scan, verify, and document malicious digital indicators (URLs, domains, IPs, file hashes, emails, APKs, and QR codes) using aggregated intelligence APIs and local ensemble AI engines.

---

## System Architecture

```text
               +-------------------------------------------+
               |              React Frontend               |
               |       (TypeScript + Vite + Zustand)       |
               +---------------------+---------------------+
                                     |
                                 REST/JSON
                                     |
                                     v
                       +-------------+-------------+
                       |       FastAPI Backend     |
                       |       (Python 3.12)       |
                       +-------------+-------------+
                                     |
                 +-------------------+-------------------+
                 |                                       |
                 v                                       v
         PostgreSQL DB                             Redis Queue
     (SQLAlchemy + Alembic)                             |
                                                        v
                                                 Celery Workers
                                            (Background Scanner Job)
                                                        |
                                       +----------------+----------------+
                                       |                                 |
                                       v                                 v
                               External Scan APIs                 Local ML Engines
                            (VirusTotal, OTX, etc.)         (Random Forest, NLP, etc.)
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Recharts, Zustand, React Router v6 |
| **Backend** | FastAPI, SQLAlchemy ORM, Alembic migrations, Pydantic v2 |
| **Database** | PostgreSQL (Supabase/Neon) or SQLite (Local fallback) |
| **Caching/Queue** | Redis, Celery (background query jobs) |
| **Machine Learning** | Scikit-Learn (Ensemble Random Forest & NLP Logistic Regression) |
| **Storage** | Supabase Storage (evidence images/PDFs uploads) |

---

## Modules Directory Structure

- **`frontend/`**: Vite TS frontend application.
  - `src/components/layout/`: Responsive collapsible sidebar, notifications bar, page layouts.
  - `src/components/shared/`: Metric blocks, score gauges, custom badges, file uploaders.
  - `src/pages/`: Dashboard maps, reporting wizards, query feeds, ML dashboards, settings panel.
  - `src/store/`: Zustand global state managers (auth, threats, alerts, UI).
- **`backend/`**: Uvicorn server FastAPI code.
  - `app/models/`: SQLAlchemy ORM mapping classes.
  - `app/schemas/`: Pydantic input/output validation models.
  - `app/routers/`: Auth routes, CRUD threat logs, admin controls, ML predictors.
  - `app/services/`: VirusTotal, Google Safe Browsing, URLHaus, PhishTank, AbuseIPDB async API scanners.
  - `app/ml/`: Local Scikit-learn Random Forest URL classifiers, Logistic Regression description taxonomies, and IsolationForest bot checkers.
  - `app/workers/`: Celery asynchronous worker task pipelines.

---

## Local Development Setup

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a python virtual environment:
   ```bash
   python -m venv .venv
   # Windows PowerShell
   .venv\Scripts\Activate.ps1
   # Linux/macOS
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the environment variables:
   ```bash
   copy .env.example .env
   ```
5. Apply database migrations:
   ```bash
   alembic upgrade head
   ```
6. Start the FastAPI backend server:
   ```bash
   uvicorn app.main:app --reload
   ```

### 2. Celery Worker (Queue Execution)

To run threat scan verification jobs in the background:
1. Ensure Redis server is active on `localhost:6379`.
2. From the `backend` folder (in a separate terminal window with `.venv` active):
   ```bash
   celery -A app.workers.celery_app worker --loglevel=info
   ```

### 3. Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start Vite dev server:
   ```bash
   npm run dev
   ```
4. Access the web dashboard at `http://localhost:5173`.

---

## API Documentation
Once the backend is running, access the interactive Swagger UI API documentation at:
- Link: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## Team & License
Developed by the CyberSentinel AI development group for the IEEE Cybersecurity Innovation Hackathon. Released under the MIT License.
