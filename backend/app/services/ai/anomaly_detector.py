from sklearn.ensemble import IsolationForest
import pandas as pd
import numpy as np

class AnomalyDetectionService:
    def __init__(self):
        # Initialize Isolation Forest (adjust parameters as needed for hackathon)
        self.model = IsolationForest(n_estimators=100, contamination=0.05, random_state=42)
        self.is_trained = False

    def train(self, data: pd.DataFrame):
        """Train the Isolation Forest model on normal/historical network traffic"""
        self.model.fit(data)
        self.is_trained = True

    def predict(self, features: list) -> bool:
        """
        Returns True if anomaly detected, False if normal.
        """
        if not self.is_trained:
            raise ValueError("Model is not trained yet.")
        
        # Reshape data for single prediction
        input_data = np.array(features).reshape(1, -1)
        prediction = self.model.predict(input_data)
        
        # Isolation Forest returns -1 for anomalies, 1 for normal
        return prediction[0] == -1

anomaly_detector = AnomalyDetectionService()