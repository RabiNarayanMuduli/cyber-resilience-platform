# 🔍 Full Project Audit — AI Cyber Resilience Platform

## Overview

A hackathon-grade full-stack cybersecurity platform with:
- **Backend**: FastAPI + Motor (async MongoDB) + Scikit-learn (Isolation Forest) + Groq LLM + RAG via SentenceTransformers
- **Frontend**: React + Vite + D3.js + Lucide Icons + Tailwind CSS
- **Scripts**: Data prep, model training, MITRE ATT&CK ingestion, demo data generation, attack graph export

---

## 🔴 Critical Bugs (Will Break at Runtime)

### 1. `frontend/src/App.jsx` — **EMPTY FILE**
The React app entry point is completely empty. `main.jsx` is also empty.
Neither routes anything to the `Dashboard` page, so the frontend renders **nothing**.

**Fix needed**: Wire up the app entry in both `main.jsx` and `App.jsx`.

---

### 2. `frontend/package.json` & `frontend/vite.config.js` — **EMPTY FILES**
The frontend `package.json` and `vite.config.js` are both empty (0 bytes).
This means `npm install` and `npm run dev` inside the `frontend/` folder will **fail completely**.

**Fix needed**: Scaffold these files with React + Vite dependencies.

---

### 3. `frontend/public/attack_graph.json` — **MISSING FILE**
[AttackGraph.jsx](file:///d:/hackaton/cyber-resilience-platform/frontend/src/components/AttackGraph.jsx) fetches `/attack_graph.json` from the public folder, but the `public/` directory is **empty**.
The D3 graph will silently fail (blank panel) until `scripts/generate_attack_graph.py` is run.

**Fix needed**: Run `python scripts/generate_attack_graph.py` (requires `networkx` in venv).

---

### 4. `backend/app/services/ai/isolation_forest.pkl` — **MISSING FILE**
[threats.py](file:///d:/hackaton/cyber-resilience-platform/backend/app/api/routes/threats.py#L36) expects this file at startup. The model has never been trained.
It gracefully falls back to returning `prediction=1, score=0.1` (always benign), so it **won't crash** but anomaly detection is **non-functional**.

**Fix needed**: Run `data_prep.py` → `generate_demo_data.py` → `train_model.py` in sequence.

---

### 5. `backend/.env` — **Placeholder GROQ_API_KEY**
```
GROQ_API_KEY="your_groq_api_key_here"
```
The Groq client is initialized at module import time in [generator.py](file:///d:/hackaton/cyber-resilience-platform/backend/app/services/llm/generator.py#L7). If Groq rejects the key, the entire LLM service will fail on every anomaly call (though it's caught by try/except and returns `{"error": "..."}`).

**Fix needed**: Replace with a real Groq API key.

---

### 6. `rag_retriever.py` — Incorrect `get_database()` call (async context issue)
In [rag_retriever.py L36](file:///d:/hackaton/cyber-resilience-platform/backend/app/services/ai/rag_retriever.py#L36), `get_database()` is called without `await` — that is correct since it's synchronous. However, **`MitreRetriever` is instantiated as a module-level singleton at import time** (line 77), which loads `SentenceTransformer('all-MiniLM-L6-v2')` on startup. This is a **heavy blocking operation** (~seconds) that runs on the main thread during import, not inside the lifespan context manager.

**Fix needed**: Lazy-initialize the model inside `get_top_techniques()` or move model loading into a startup event.

---

### 7. `response_engine.py` — Deprecated `datetime.utcnow()`
[response_engine.py L27](file:///d:/hackaton/cyber-resilience-platform/backend/app/services/ir/response_engine.py#L27) uses `datetime.utcnow()` which is deprecated in Python 3.12+.

```python
# ❌ Deprecated
timestamp = datetime.utcnow().isoformat()

# ✅ Fix
timestamp = datetime.now(timezone.utc).isoformat()
```

---

## 🟡 Moderate Issues

### 8. `root package.json` — Wrong location for frontend dependencies
The root `package.json` contains `d3` and `lucide-react`, but the frontend has no `package.json`. Dependencies should live in `frontend/package.json`, not the root, to keep the Vite build self-contained.

---

### 9. `Dashboard.jsx` — Uses Tailwind classes, but Tailwind is NOT set up
[Dashboard.jsx](file:///d:/hackaton/cyber-resilience-platform/frontend/src/pages/Dashboard.jsx), [AuditLogTable.jsx](file:///d:/hackaton/cyber-resilience-platform/frontend/src/components/AuditLogTable.jsx), and all other components use Tailwind CSS utility classes (`bg-gray-900`, `text-gray-100`, etc.), but there's **no Tailwind CSS installed or configured** in either `package.json` (both empty). The UI will render **unstyled raw HTML**.

**Fix needed**: Add Tailwind CSS to the Vite project setup.

---

### 10. `AttackGraph.jsx` — No drag behavior on D3 nodes
[AttackGraph.jsx](file:///d:/hackaton/cyber-resilience-platform/frontend/src/components/AttackGraph.jsx) shows `cursor-grab` in the CSS but never implements `d3.drag()`. Nodes are not draggable. Not a crash, but misleading UX.

---

### 11. `AuditLogTable.jsx` / `DashboardCards.jsx` — Hardcoded static data
Both components use hardcoded `dummyLogs` and static `metrics` arrays instead of fetching from the backend API (`GET /api/v1/threats/...`). There is no `services/` layer or `store/` state implemented in the frontend (both dirs are **empty**).

---

### 12. `train_model.py` — Data path mismatch with `generate_demo_data.py`
- `generate_demo_data.py` outputs to `../data/mock_network_logs.csv`
- `train_model.py` reads from `../data/processed/cicids2017_cleaned.csv` (CICIDS2017 dataset, not the mock data)
- `data_prep.py` expects a raw CICIDS2017 CSV at `../data/raw/Friday-WorkingHours-...csv`

For the hackathon demo there's **no end-to-end script** connecting the mock data → training. You'd need to either:
  - Point `train_model.py` to `mock_network_logs.csv` directly (skipping `data_prep.py`), or
  - Add a `data/` folder with the CICIDS2017 dataset (large download).

---

### 13. `mitre_ingest.py` — No `data/` directory exists
When the script runs, it connects to MongoDB fine, but there's no guard if the MITRE download URL changes or the STIX format changes. This is minor given existing error handling.

---

### 14. `backend/app/api/routes/__init__.py` — Not present (routes discovery)
The `api/routes/` folder only has `threats.py`. The `__init__.py` is missing from `api/routes/`. Python will still find it (Python 3 namespace packages), but it's inconsistent with the rest of the project.

---

## 🟢 What's Working Well

| Component | Status |
|---|---|
| FastAPI app structure with lifespan | ✅ Correct |
| Async MongoDB with Motor | ✅ Correct |
| Isolation Forest inference offloaded to thread pool (`asyncio.to_thread`) | ✅ Best practice |
| AuditLogSchema with timezone-aware UTC timestamp | ✅ Correct (Python 3.12+ safe) |
| Groq LLM call wrapped in `asyncio.to_thread` | ✅ Correct |
| RAG cosine similarity logic | ✅ Correct |
| Tiered IR playbook (Critical / High / Warning) | ✅ Clean design |
| MITRE ingestion error handling (timeout, HTTP, general) | ✅ Solid |
| `generate_demo_data.py` — realistic APT kill chain data | ✅ Well thought out |
| `data_prep.py` — handles CICIDS2017 quirks (inf values, whitespace headers) | ✅ Correct |
| `AttackGraph.jsx` D3 force simulation + color coding | ✅ Good implementation |
| `AuditLogTable.jsx` confidence bar + status badges | ✅ Clean UI |

---

## 🛠️ Priority Fix Order

| # | Issue | Impact | Effort |
|---|---|---|---|
| 1 | Fill `main.jsx` + `App.jsx` to render `Dashboard` | 🔴 Frontend dead | Low |
| 2 | Scaffold `frontend/package.json` + `vite.config.js` with React/Vite/Tailwind | 🔴 Can't build | Low |
| 3 | Set real `GROQ_API_KEY` in `.env` | 🔴 LLM broken | Low |
| 4 | Run `generate_attack_graph.py` to create `public/attack_graph.json` | 🔴 Graph empty | Low |
| 5 | Train the model (run scripts in order) | 🟡 Anomaly detection is a no-op | Medium |
| 6 | Fix `datetime.utcnow()` → `datetime.now(timezone.utc)` in `response_engine.py` | 🟡 Python 3.12+ warning | Low |
| 7 | Lazy-initialize `SentenceTransformer` in `rag_retriever.py` | 🟡 Slow cold start | Low |
| 8 | Connect `AuditLogTable` to live backend API | 🟡 Always shows dummy data | Medium |
| 9 | Add drag behavior to D3 graph | 🟢 UX polish | Low |

---

## Architecture Diagram

```mermaid
graph TD
    subgraph Frontend [React Frontend - Vite]
        A[main.jsx] --> B[App.jsx]
        B --> C[Dashboard.jsx]
        C --> D[DashboardCards.jsx]
        C --> E[AuditLogTable.jsx]
        C --> F[AttackGraph.jsx]
    end

    subgraph Backend [FastAPI Backend]
        G[run.py] --> H[main.py]
        H --> I[threats.py route]
        I --> J[AnomalyDetector - IF model]
        I --> K[RAG Retriever - SentenceTransformer]
        I --> L[LLM Generator - Groq/Llama3]
        I --> M[IR Engine]
        I --> N[MongoDB - audit_logs]
    end

    subgraph Scripts
        O[generate_demo_data.py] --> P[data/mock_network_logs.csv]
        Q[data_prep.py] --> R[data/processed/cleaned.csv]
        R --> S[train_model.py]
        S --> T[isolation_forest.pkl]
        U[mitre_ingest.py] --> N2[MongoDB - mitre_techniques]
        V[generate_attack_graph.py] --> W[public/attack_graph.json]
    end

    T --> J
    N2 --> K
    W --> F
    F -.->|fetch /attack_graph.json| W
    E -.->|currently hardcoded| E
```
