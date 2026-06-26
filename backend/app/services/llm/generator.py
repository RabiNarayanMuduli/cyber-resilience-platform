import json
import os
from groq import Groq
from app.core.config import settings

# Initialize Groq Client
client = Groq(api_key=settings.GROQ_API_KEY)


def generate_threat_insight(anomaly_data: dict, mitre_context: list) -> dict:
    """
    Generates a structured JSON response from Llama 3 explaining the threat.

    NOTE: This is a synchronous function. Call it with asyncio.to_thread() from
    async routes to avoid blocking the event loop.
    """

    # Prepare the MITRE context string from RAG retrieval results
    context_str = "\n".join(
        [
            f"- {t['mitre_id']}: {t['name']} (Similarity: {t['score']:.2f})\n"
            f"  Details: {t['description']}"
            for t in mitre_context
        ]
    )

    system_prompt = """
    You are an expert Cybersecurity AI Analyst. Your task is to analyze network anomalies
    and map them to the MITRE ATT&CK framework using the provided context.

    You MUST output your response in strict JSON format matching this schema exactly:
    {
      "mapped_technique": "TXXXX: Technique Name",
      "attack_explanation": "A concise explanation of what the attacker is doing based on the network logs.",
      "predicted_next_step": "What the attacker will likely do next if not stopped.",
      "defense_actions": [
        "Action 1",
        "Action 2",
        "Action 3"
      ]
    }
    """

    user_prompt = f"""
    Network Anomaly Detected:
    {anomaly_data}

    Relevant MITRE ATT&CK Context Retrieved:
    {context_str}

    Based on the context, map this anomaly to the most likely MITRE technique, explain the attack,
    predict the next step, and suggest 3 immediate defense actions.
    """

    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",  # Fast and cost-effective for hackathon
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.2,                           # Low temperature for analytical consistency
            response_format={"type": "json_object"},   # Enforce JSON output (Groq native support)
        )

        return json.loads(response.choices[0].message.content)

    except Exception as e:
        return {"error": f"LLM generation failed: {str(e)}"}