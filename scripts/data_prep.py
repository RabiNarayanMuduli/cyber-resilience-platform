import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
import os

def prepare_cicids_data(input_csv: str, output_csv: str):
    print("Loading dataset...")
    # Load dataset (adjust chunking if memory is limited)
    df = pd.read_csv(input_csv)

    # 1. Strip whitespace from column names (CICIDS2017 has leading spaces in headers)
    df.columns = df.columns.str.strip()

    # 2. Select Important Features
    # These are commonly highly predictive features in CICIDS2017 for network anomalies
    features = [
        'Destination Port', 'Flow Duration', 'Total Fwd Packets',
        'Total Backward Packets', 'Total Length of Fwd Packets',
        'Total Length of Bwd Packets', 'Flow Bytes/s', 'Flow Packets/s',
        'Label' # Keeping Label for validation, though Isolation Forest is unsupervised
    ]
    
    # Check if features exist, otherwise use available ones
    available_features = [f for f in features if f in df.columns]
    df = df[available_features]

    print("Cleaning missing and infinite values...")
    # 3. Clean missing values and known infinite value quirks in CICIDS2017
    df.replace([np.inf, -np.inf], np.nan, inplace=True)
    df.dropna(inplace=True)

    # 4. Normalize Data (excluding the Label column if present)
    print("Normalizing features...")
    feature_cols = [col for col in df.columns if col != 'Label']
    scaler = StandardScaler()
    df[feature_cols] = scaler.fit_transform(df[feature_cols])

    # 5. Save processed dataset
    print(f"Saving processed data to {output_csv}...")
    os.makedirs(os.path.dirname(output_csv), exist_ok=True)
    df.to_csv(output_csv, index=False)
    print("Data preparation complete!")

if __name__ == "__main__":
    # Update these paths to where you saved the CICIDS2017 csv
    INPUT_FILE = "../data/raw/Friday-WorkingHours-Afternoon-DDos.pcap_ISCX.csv" 
    OUTPUT_FILE = "../data/processed/cicids2017_cleaned.csv"
    prepare_cicids_data(INPUT_FILE, OUTPUT_FILE)