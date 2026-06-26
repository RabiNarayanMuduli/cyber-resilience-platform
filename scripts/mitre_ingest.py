import requests
import json
from pymongo import MongoClient
from sentence_transformers import SentenceTransformer

from pathlib import Path

# Load MongoDB connection settings from backend/.env if available
SCRIPT_DIR = Path(__file__).parent.resolve()
ENV_PATH = SCRIPT_DIR.parent / "backend" / ".env"

mongodb_url = "mongodb://localhost:27017"
database_name = "cyber_resilience_db"

if ENV_PATH.exists():
    with open(ENV_PATH, "r") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if "=" in line:
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip('"').strip("'")
                if key == "MONGODB_URL":
                    mongodb_url = val
                elif key == "DATABASE_NAME":
                    database_name = val

# Print safety: mask connection credentials
safe_url = mongodb_url.split('@')[-1] if '@' in mongodb_url else mongodb_url
print(f"Connecting to MongoDB at: {safe_url} (DB: {database_name})")

client = MongoClient(mongodb_url)
db = client[database_name]
collection = db["mitre_techniques"]


def load_and_embed_mitre_data():
    print("Downloading MITRE ATT&CK Enterprise data...")
    url = "https://raw.githubusercontent.com/mitre/cti/master/enterprise-attack/enterprise-attack.json"

    try:
        response = requests.get(url, timeout=60)
        response.raise_for_status()           # Raises HTTPError for 4xx/5xx responses
    except requests.exceptions.Timeout:
        print("❌ Download timed out. Check your internet connection and try again.")
        return
    except requests.exceptions.HTTPError as e:
        print(f"❌ HTTP error while downloading MITRE data: {e}")
        return
    except requests.exceptions.RequestException as e:
        print(f"❌ Failed to download MITRE data: {e}")
        return

    data = response.json()

    print("Loading Sentence Transformer model...")
    # all-MiniLM-L6-v2: fast, lightweight, great for semantic search
    model = SentenceTransformer('all-MiniLM-L6-v2')

    techniques = []
    print("Parsing techniques and generating embeddings...")

    # Parse STIX JSON structure
    for obj in data.get("objects", []):
        # Only process attack patterns that are not revoked/deprecated
        if (
            obj.get("type") == "attack-pattern"
            and not obj.get("revoked")
            and not obj.get("x_mitre_deprecated")
        ):
            # Extract MITRE ID from external references
            mitre_id = next(
                (
                    ext["external_id"]
                    for ext in obj.get("external_references", [])
                    if ext.get("source_name") == "mitre-attack"
                ),
                "Unknown",
            )
            name = obj.get("name", "")
            description = obj.get("description", "")

            # Chunking: use the first 1000 characters of description for embedding
            # as it contains the core definition of the technique
            chunk_text = f"{name}: {description[:1000]}"
            embedding = model.encode(chunk_text).tolist()

            techniques.append(
                {
                    "mitre_id": mitre_id,
                    "name": name,
                    "description": description,
                    "embedding": embedding,
                }
            )

    print(f"Storing {len(techniques)} techniques into MongoDB...")

    # Clear old data then insert fresh batch
    collection.delete_many({})
    if techniques:
        collection.insert_many(techniques)
        print(f"[OK] Ingestion complete! {len(techniques)} techniques stored.")
    else:
        print("[WARN] No techniques found in the downloaded data. Check the MITRE source URL.")


if __name__ == "__main__":
    load_and_embed_mitre_data()