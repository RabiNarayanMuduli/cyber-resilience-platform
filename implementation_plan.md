# Fix All Issues — AI Cyber Resilience Platform

Fixing every identified bug and gap across frontend scaffolding, backend code quality, and data pipeline connectivity.

## Proposed Changes

---

### 1. Frontend — Scaffold Missing Build Infrastructure

#### [MODIFY] frontend/package.json
Add full Vite + React + Tailwind CSS + dependencies (d3, lucide-react, axios).

#### [MODIFY] frontend/vite.config.js
Add Vite config with React plugin and proxy to backend (`/api → http://localhost:8000`).

#### [NEW] frontend/src/index.css
Add Tailwind directives (`@tailwind base/components/utilities`) + Google Font (Inter).

#### [NEW] frontend/tailwind.config.js
Add Tailwind config scoped to `src/**`.

#### [NEW] frontend/postcss.config.js
Add PostCSS config for Tailwind + Autoprefixer.

---

### 2. Frontend — Wire Up React Entry Points

#### [MODIFY] frontend/src/main.jsx
Mount `<App />` into `#root` with React 18 `createRoot`.

#### [MODIFY] frontend/src/App.jsx
Render `<Dashboard />` page (single-page app, no router needed for hackathon).

---

### 3. Frontend — Connect AuditLogTable to Live Backend API

#### [NEW] frontend/src/services/api.js
Axios-based API client pointing to `http://localhost:8000`.

#### [MODIFY] frontend/src/components/AuditLogTable.jsx
Replace hardcoded dummy data with live `GET /api/v1/threats/audit-logs` fetch using React `useEffect` + `useState`.

#### [NEW] backend/app/api/routes/threats.py (add endpoint)
Add `GET /audit-logs` endpoint that reads from MongoDB `audit_logs` collection.

---

### 4. Frontend — Add D3 Drag Behavior to AttackGraph

#### [MODIFY] frontend/src/components/AttackGraph.jsx
Add `d3.drag()` handler so nodes are actually draggable (matching the `cursor-grab` hint already in the CSS).

---

### 5. Backend — Bug Fixes

#### [MODIFY] backend/app/services/ir/response_engine.py
Fix deprecated `datetime.utcnow()` → `datetime.now(timezone.utc)`.

#### [MODIFY] backend/app/services/ai/rag_retriever.py
Lazy-initialize `SentenceTransformer` inside `get_top_techniques()` instead of at module import time.

#### [NEW] backend/app/api/routes/__init__.py
Add missing `__init__.py` to routes package.

---

### 6. Scripts — Fix Data Pipeline Path Mismatch

#### [MODIFY] scripts/train_model.py
Change default `TRAIN_CSV` to point to the generated mock data file (`../data/mock_network_logs.csv`) so the pipeline works end-to-end without needing the full CICIDS2017 dataset.

---

### 7. Run Scripts — Generate Missing Assets

- Run `scripts/generate_attack_graph.py` → creates `frontend/public/attack_graph.json`
- Run `scripts/generate_demo_data.py` → creates `data/mock_network_logs.csv`
- Run `scripts/train_model.py` → creates `backend/app/services/ai/isolation_forest.pkl`

> **Note**: `GROQ_API_KEY` cannot be fixed automatically — you must add your real key to `backend/.env`.

## Verification Plan

### Automated
- `python -c "import pickle; m = pickle.load(open('backend/app/services/ai/isolation_forest.pkl','rb')); print('model OK')"` — verify model saved
- `python -c "import json; json.load(open('frontend/public/attack_graph.json'))"` — verify graph JSON

### Manual
- Run backend: `cd backend && python run.py` — should say "model loaded" + "Connected to MongoDB"
- Run frontend: `cd frontend && npm install && npm run dev` — should open dashboard on `localhost:5173`
- Hit `POST /api/v1/threats/detect` with anomalous data — should log to MongoDB
- Refresh dashboard — audit log table should populate from live data
