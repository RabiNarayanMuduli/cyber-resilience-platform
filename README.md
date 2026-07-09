# AI Cyber Resilience Platform
**ET AI Hackathon 2026 — Problem 7**

An AI-powered Cyber Resilience platform for critical national infrastructure that autonomously detects behavioural anomalies, maps attacks to MITRE ATT&CK, and orchestrates containment — compressing detection from 18 days to 8 seconds.

🔗 **GitHub:** https://github.com/RabiNarayanMuduli/cyber-resilience-platform

---

## Demo
> Simulate a real APT attack and watch the AI detect, classify, and respond autonomously.

- ▶ T1078 — Initial Access (SSH Brute Force)
- ▶ T1021 — Lateral Movement (SMB)
- ▶ T1041 — Data Exfiltration (HTTPS Burst)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Anomaly Detection | Python + Isolation Forest (scikit-learn) |
| Threat Intelligence | RAG over 697 MITRE ATT&CK techniques |
| LLM | Groq API — LLaMA 3.1 8B Instant |
| Backend | FastAPI + Motor (async MongoDB) |
| Database | MongoDB Atlas |
| Frontend | React + Vite + Tailwind CSS |
| Attack Graph | D3.js force simulation |

---

## Key Results

| Metric | Traditional SOC | This Platform |
|---|---|---|
| Mean Time to Detect | 18 days | 8 seconds |
| Mean Time to Respond | Hours | < 1 second |
| MITRE techniques covered | Manual lookup | 697 automated |
| IR actions automated | 0% | 100% |

---

## Architecture

```
Network Flows
      ↓
Isolation Forest → Anomaly Score
      ↓
RAG Retriever (697 MITRE techniques) → Top 3 TTP Matches
      ↓
Groq LLaMA 3 → Attack Explanation + Next Step Prediction
      ↓
IR Engine → block_ip → isolate_endpoint → notify_soc
      ↓
MongoDB Atlas → Full Audit Trail
      ↓
React Dashboard → Live D3 Attack Graph + IR Logs
```

---

## Setup & Run

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB Atlas account
- Groq API key (free at https://console.groq.com)

### 1. Clone the repo
```bash
git clone https://github.com/RabiNarayanMuduli/cyber-resilience-platform.git
cd cyber-resilience-platform
```

### 2. Setup environment
```bash
cp backend/.env.example backend/.env
# Edit backend/.env and add your real keys
```

### 3. Setup Python environment
```bash
python -m venv .venv
.venv\Scripts\Activate.ps1    # Windows
source .venv/bin/activate     # Mac/Linux
pip install -r backend/requirements.txt
```

### 4. Run data pipeline (first time only)
```bash
python scripts/generate_demo_data.py
python scripts/train_model.py
python scripts/generate_attack_graph.py
python scripts/mitre_ingest.py
```

### 5. Start backend
```bash
cd backend
python run.py
# API at http://localhost:8000
# Swagger docs at http://localhost:8000/docs
```

### 6. Start frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
# Dashboard at http://localhost:5173
```

---

## Features

- **Behavioural anomaly detection** — no signature database needed
- **MITRE ATT&CK RAG** — 697 techniques, semantic search via SentenceTransformer
- **LLM threat analysis** — Groq LLaMA 3 explains attack + predicts next move
- **Autonomous IR playbook** — block, isolate, notify in under 1 second
- **Live attack graph** — D3.js kill chain animates active attack path
- **Full audit trail** — every action logged to MongoDB with timestamp and confidence
- **MTTD: 18 days → 8 seconds** — 99.9% faster than traditional SOC

---

## Scenario
Modelled on real Indian government infrastructure attacks:
- **AIIMS Delhi** — ransomware paralysed hospital for 2+ weeks (2022)
- **CBSE** — coordinated cyberattack compromised student data ahead of board exams (2026)

---

## Judging Criteria Coverage

| Criterion | Implementation |
|---|---|
| Innovation (25%) | RAG + Isolation Forest + LLM — zero signatures, zero rules |
| Business Impact (25%) | CBSE/AIIMS framing, 18 days → 8 seconds MTTD |
| Technical Excellence (20%) | Async FastAPI, Motor, real ML model, 697-technique RAG |
| Scalability (15%) | MongoDB Atlas, stateless API, retrainable model |
| User Experience (15%) | Dark dashboard, live D3 graph, one-click attack simulation |

---

## Team
**Rabi Narayan Muduli** **Gourav sekhar senapati** **Karishma Jena**  
MSc IT Management, Ravenshaw University 2026  
Salipur, Cuttack, Odisha
