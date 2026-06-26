import pandas as pd
import pickle
from sklearn.ensemble import IsolationForest
import os
from pathlib import Path

# Resolve paths relative to this script's location, not the CWD.
SCRIPT_DIR = Path(__file__).parent.resolve()
PROJECT_ROOT = SCRIPT_DIR.parent

def train_isolation_forest(train_data_csv: str, model_output_path: str):
    print("Loading processed training data...")
    df = pd.read_csv(train_data_csv)

    # Drop the 'Label' column if it exists since IF is unsupervised
    if 'Label' in df.columns:
        X_train = df.drop(columns=['Label'])
    else:
        X_train = df

    print("Initializing Isolation Forest...")
    # contamination represents the expected percentage of anomalies (adjust based on hackathon needs)
    model = IsolationForest(
        n_estimators=100,
        max_samples='auto',
        contamination=0.05,
        random_state=42,
        n_jobs=-1 # Use all CPU cores
    )

    print("Training model (this might take a moment)...")
    model.fit(X_train)

    # Output sample predictions and anomaly scores for the first 5 rows
    print("\n--- Sample Predictions ---")
    # Predict returns 1 for normal, -1 for anomaly
    predictions = model.predict(X_train.head(5))
    # decision_function returns average anomaly score (lower means more anomalous)
    scores = model.decision_function(X_train.head(5))

    for i in range(5):
        is_anomaly = "True" if predictions[i] == -1 else "False"
        print(f"Row {i} -> Anomaly: {is_anomaly} | Score: {scores[i]:.4f}")

    # Save model as pickle file
    print(f"\nSaving model to {model_output_path}...")
    os.makedirs(os.path.dirname(model_output_path), exist_ok=True)
    with open(model_output_path, 'wb') as f:
        pickle.dump(model, f)
    print("Training complete and model saved!")

if __name__ == "__main__":
    # ✅ FIX: Use __file__-relative absolute paths so this script works
    # regardless of which directory it is called from.
    # (Original: relative paths like ../data/... were CWD-dependent)
    TRAIN_CSV = str(PROJECT_ROOT / "data" / "mock_network_logs.csv")
    MODEL_PATH = str(PROJECT_ROOT / "backend" / "app" / "services" / "ai" / "isolation_forest.pkl")
    train_isolation_forest(TRAIN_CSV, MODEL_PATH)