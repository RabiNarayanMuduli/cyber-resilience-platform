from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
import pickle
import numpy as np
import os
import asyncio

from app.db.mongodb import get_database
from app.models.audit_log import AuditLogSchema
from app.services.ir.response_engine import ir_engine
from app.services.ai.rag_retriever import rag_retriever
from app.services.llm.generator import generate_threat_insight

router = APIRouter()

# ---------------------------------------------------------------------------
# Request Schema
# ---------------------------------------------------------------------------

class NetworkLogInput(BaseModel):
    destination_port: int = Field(..., example=443, description="Destination port of the flow")
    flow_duration: float = Field(..., example=120000.0, description="Duration of the flow in microseconds")
    total_fwd_packets: int = Field(..., example=15, description="Total forward packets")
    total_bwd_packets: int = Field(..., example=10, description="Total backward packets")
    total_length_fwd_packets: float = Field(..., example=5000.0, description="Total length of forward packets")
    total_length_bwd_packets: float = Field(..., example=3000.0, description="Total length of backward packets")
    flow_bytes_per_s: float = Field(..., example=12345.67, description="Flow bytes per second")
    flow_packets_per_s: float = Field(..., example=50.0, description="Flow packets per second")
    source_ip: str = Field(..., example="192.168.1.50", description="Source IP address of the flow")
    endpoint_id: str = Field(..., example="USER-PC-01", description="Endpoint identifier")

# ---------------------------------------------------------------------------
# Load ML Model (Isolation Forest)
# ---------------------------------------------------------------------------

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "services", "ai", "isolation_forest.pkl")
ml_model = None

def load_model():
    """Load the Isolation Forest model from disk (called at startup)."""
    global ml_model
    if os.path.exists(MODEL_PATH):
        with open(MODEL_PATH, "rb") as f:
            ml_model = pickle.load(f)
        print("[OK] Isolation Forest model loaded successfully.")
    else:
        print("[WARN] isolation_forest.pkl not found. Run scripts/train_model.py first.")
        ml_model = None

# ---------------------------------------------------------------------------
# Helper: Save audit log entry to MongoDB
# ---------------------------------------------------------------------------

async def save_audit_log(
    db,
    action: str,
    reason: str,
    confidence: float,
    status: str,
    target_ip: str | None = None,
    endpoint_id: str | None = None,
):
    log_entry = AuditLogSchema(
        action=action,
        reason=reason,
        confidence=confidence,
        status=status,
        target_ip=target_ip,
        endpoint_id=endpoint_id,
    )
    await db["audit_logs"].insert_one(log_entry.model_dump())

# ---------------------------------------------------------------------------
# Helper: Run blocking ML inference off the event loop
# ---------------------------------------------------------------------------

def _run_inference(features: list) -> tuple[int, float]:
    """Returns (prediction, normalized_score). Runs synchronously."""
    if ml_model is None:
        # Fallback: simulate a benign sample when model is missing
        return 1, 0.1

    feature_array = np.array([features])
    prediction = int(ml_model.predict(feature_array)[0])          # 1 = normal, -1 = anomaly
    raw_score = float(ml_model.decision_function(feature_array)[0])

    # Normalize: decision_function returns negative-leaning scores for anomalies.
    # Map to [0, 1] where higher = more anomalous.
    normalized_score = float(np.clip(1 - (raw_score + 0.5), 0.0, 1.0))
    return prediction, normalized_score

# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------

@router.post("/detect", summary="Detect network anomaly and trigger IR")
async def detect_anomaly(log_data: NetworkLogInput, db=Depends(get_database)):
    """
    Accepts a network flow log, runs Isolation Forest inference,
    maps detected anomalies to MITRE ATT&CK via RAG, generates an LLM
    threat insight, and executes the Incident Response playbook.
    """

    # 1. Build feature vector matching the training feature order in data_prep.py
    features = [
        log_data.destination_port,
        log_data.flow_duration,
        log_data.total_fwd_packets,
        log_data.total_bwd_packets,
        log_data.total_length_fwd_packets,
        log_data.total_length_bwd_packets,
        log_data.flow_bytes_per_s,
        log_data.flow_packets_per_s,
    ]

    # 2. Run blocking ML inference on a thread pool to avoid blocking the event loop
    prediction, normalized_score = await asyncio.to_thread(_run_inference, features)

    is_anomaly = prediction == -1
    response_actions_taken = []
    llm_insight = None

    if is_anomaly:
        # 3. RAG: retrieve top MITRE ATT&CK techniques matching this anomaly
        anomaly_description = (
            f"Network flow anomaly detected: port={log_data.destination_port}, "
            f"duration={log_data.flow_duration}µs, "
            f"fwd_pkts={log_data.total_fwd_packets}, bwd_pkts={log_data.total_bwd_packets}, "
            f"bytes/s={log_data.flow_bytes_per_s:.2f}, pkts/s={log_data.flow_packets_per_s:.2f}"
        )
        mitre_context = await rag_retriever.get_top_techniques(anomaly_description, top_k=3)

        # 4. LLM: generate structured threat insight (runs in thread to avoid blocking)
        llm_insight = await asyncio.to_thread(
            generate_threat_insight,
            log_data.model_dump(exclude={"source_ip", "endpoint_id"}),
            mitre_context,
        )

        # 5. IR Engine: execute tiered response playbook
        execution_logs = ir_engine.execute_response(
            anomaly_score=normalized_score,
            source_ip=log_data.source_ip,
            endpoint_id=log_data.endpoint_id,
        )

        # 6. Persist every IR action to MongoDB audit log
        for action_log in execution_logs:
            await save_audit_log(
                db=db,
                action=action_log["action"],
                reason=action_log["log"],
                confidence=normalized_score,
                status="success",
                target_ip=log_data.source_ip,
                endpoint_id=log_data.endpoint_id,
            )
            response_actions_taken.append(action_log["action"])

    return {
        "anomaly": is_anomaly,
        "score": round(normalized_score, 4),
        "actions_triggered": response_actions_taken,
        "llm_insight": llm_insight,
    }


# ---------------------------------------------------------------------------
# GET /audit-logs — Fetch recent IR audit log entries
# ---------------------------------------------------------------------------

@router.get("/audit-logs", summary="Retrieve recent IR audit log entries")
async def get_audit_logs(limit: int = 50, db=Depends(get_database)):
    """
    Returns the most recent incident response audit log entries from MongoDB,
    sorted by timestamp descending (newest first).
    """
    cursor = db["audit_logs"].find(
        {},
        {"_id": 0}  # Exclude Mongo _id; include all other fields
    ).sort("timestamp", -1).limit(limit)

    logs = await cursor.to_list(length=limit)
    return logs