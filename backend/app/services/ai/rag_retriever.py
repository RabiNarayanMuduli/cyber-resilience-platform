from sentence_transformers import SentenceTransformer
from app.db.mongodb import get_database
import numpy as np


class MitreRetriever:
    def __init__(self):
        # ✅ FIX: Lazy-initialize the model — do NOT load at import time.
        # SentenceTransformer('all-MiniLM-L6-v2') blocks the main thread for
        # several seconds and should only run when first needed, not at startup.
        self._model = None

    @property
    def model(self) -> SentenceTransformer:
        """Lazy loader: downloads and caches the model on first use."""
        if self._model is None:
            print("[INFO] Loading SentenceTransformer model (first use)...")
            self._model = SentenceTransformer('all-MiniLM-L6-v2')
            print("[OK] SentenceTransformer model loaded.")
        return self._model

    def cosine_similarity(self, v1, v2) -> float:
        """Calculate cosine similarity between two vectors."""
        v1 = np.array(v1)
        v2 = np.array(v2)
        norm_v1 = np.linalg.norm(v1)
        norm_v2 = np.linalg.norm(v2)
        if norm_v1 == 0 or norm_v2 == 0:
            return 0.0
        return float(np.dot(v1, v2) / (norm_v1 * norm_v2))

    async def get_top_techniques(self, anomaly_description: str, top_k: int = 3) -> list:
        """
        Retrieve the top-k MITRE techniques most similar to an anomaly description.

        Steps:
          1. Embed the query string (triggers lazy model load if needed).
          2. Fetch all technique documents from MongoDB (fast for ~600 docs).
          3. Rank by cosine similarity.
          4. Return the top_k results with truncated descriptions to save bandwidth.
        """

        # 1. Embed the query (model loaded lazily on first call)
        query_embedding = self.model.encode(anomaly_description).tolist()

        # 2. Fetch all techniques from MongoDB
        db = get_database()
        if db is None:
            raise RuntimeError(
                "Database connection is not available. "
                "Ensure connect_to_mongo() has been called during startup."
            )

        cursor = db["mitre_techniques"].find(
            {},
            {"_id": 0, "mitre_id": 1, "name": 1, "description": 1, "embedding": 1},
        )
        techniques = await cursor.to_list(length=1000)

        if not techniques:
            return []

        # 3. Calculate cosine similarity scores
        results = []
        for tech in techniques:
            score = self.cosine_similarity(query_embedding, tech.get("embedding", []))
            results.append(
                {
                    "mitre_id": tech["mitre_id"],
                    "name": tech["name"],
                    "description": tech["description"],
                    "score": score,
                }
            )

        # 4. Sort descending and pick top_k
        results.sort(key=lambda x: x["score"], reverse=True)
        top_results = results[:top_k]

        # Truncate descriptions to keep LLM context compact
        for res in top_results:
            res["description"] = res["description"][:300] + "..."

        return top_results


# Singleton instance — model is NOT loaded until first get_top_techniques() call
rag_retriever = MitreRetriever()