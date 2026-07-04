import os
import joblib
from sklearn.ensemble import IsolationForest
import numpy as np

MODEL_PATH = os.path.join(os.path.dirname(__file__), "anomaly_model.joblib")

def train_and_save_anomaly_model():
    """Train an IsolationForest model on simulated normal user behaviour patterns."""
    # Features: [reports_per_hour, duplicate_ratio, avg_description_length, account_age_days]
    # Normal user reporting profiles
    normal_data = [
        [0.1, 0.05, 120, 30],
        [0.2, 0.1, 85, 45],
        [0.05, 0.0, 150, 90],
        [0.3, 0.0, 200, 15],
        [0.15, 0.15, 75, 120],
        [0.1, 0.0, 110, 60],
        [0.4, 0.05, 95, 10],
        [0.08, 0.0, 180, 150],
        [0.25, 0.1, 130, 8],
        [0.12, 0.08, 90, 40]
    ]
    
    # Train IsolationForest
    # contamination=0.1 means we expect roughly 10% anomalies
    model = IsolationForest(n_estimators=50, contamination=0.1, random_state=42)
    model.fit(normal_data)
    
    # Save model
    joblib.dump(model, MODEL_PATH)
    print(f"Anomaly detector model saved to {MODEL_PATH}")
    return model

# Load or auto-train
if os.path.exists(MODEL_PATH):
    try:
        anomaly_model = joblib.load(MODEL_PATH)
    except Exception:
        anomaly_model = train_and_save_anomaly_model()
else:
    anomaly_model = train_and_save_anomaly_model()

def detect_anomalous_user(reports_per_hour: float, duplicate_ratio: float, avg_description_length: float, account_age_days: float) -> dict:
    """Detect if user behaviour is anomalous/bot-like. Returns anomaly prediction and decision score."""
    features = [reports_per_hour, duplicate_ratio, avg_description_length, account_age_days]
    features_arr = np.array([features])
    
    # Predict (-1 is anomaly, 1 is normal)
    pred = anomaly_model.predict(features_arr)[0]
    
    # Decision function returns distance to separating hyperplane (negative means outlier)
    raw_score = float(anomaly_model.decision_function(features_arr)[0])
    
    # Normalize score to an intuitive percentage (0 to 100, where higher is more anomalous/suspicious)
    # raw_score is roughly between -0.5 and 0.5. Let's map it.
    suspicion_score = round(max(0.0, min(100.0, (0.2 - raw_score) * 150)), 2)
    
    return {
        "is_anomaly": bool(pred == -1),
        "suspicion_score": suspicion_score,
        "raw_score": raw_score
    }
