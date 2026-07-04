import os
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
import numpy as np

MODEL_PATH = os.path.join(os.path.dirname(__file__), "nlp_model.joblib")
VEC_PATH = os.path.join(os.path.dirname(__file__), "nlp_vectorizer.joblib")

CATEGORIES = [
    "Phishing", "Malware", "Scam", "Ransomware", 
    "Fake Banking", "Fake UPI", "Botnet", "Spam", "Unknown"
]

def train_and_save_nlp_model():
    """Train a TF-IDF + LogisticRegression model on a synthetic threat description dataset."""
    # Simulated threat description texts
    texts = [
        # Phishing
        "Received a suspicious email with a link to verify my bank account credentials. Page asked for my password.",
        "Phishing link pretending to be Netflix account billing update page.",
        "Got an email claiming my apple id is locked, clicked on the login link which looks fake.",
        # Malware
        "A malicious trojan horse exe file downloaded in the background when running a crack script.",
        "This software contains spyware that logs keyboard strokes and sends them to a remote server.",
        "Detected an apk file containing android malware that steals SMS codes.",
        # Scam
        "A website promising free money and double returns if I deposit crypto to their wallet address.",
        "Fake reward website claiming I won an iPhone, asking for delivery fee payment.",
        "Investment platform scam that freezes withdrawals after depositing money.",
        # Ransomware
        "All my files were encrypted and renamed with .locked extension. Ransom note demands Bitcoin.",
        "WannaCry ransomware infected the office computer, asking for money to decrypt files.",
        "System locked by decrypt-my-files malware, demanding payments.",
        # Fake Banking
        "Impersonation of HDFC banking portal, requesting online banking credentials and secure PIN.",
        "Fake banking application hosted on a rogue site requesting credit card PIN.",
        "Lookalike SBI net banking login page trying to steal credentials.",
        # Fake UPI
        "QR code scam requesting merchant payment. Claimed it was a cash back reward scan.",
        "Fake UPI support account on Twitter asked me to send money via payment link.",
        "Fraudulent GPay QR code requesting money instead of sending it.",
        # Botnet
        "Server traffic spiked, host communicating with command and control botnet server IPs.",
        "Infected device performing DDoS attacks as part of a Mirai botnet swarm.",
        "Detected active backdoor connection communicating with C2 server.",
        # Spam
        "Receiving promotional drug emails daily from random domains.",
        "Huge wave of unsolicited advertising emails clogging the inbox.",
        "Spam messages advertising online gambling and casinos.",
        # Unknown / Safe
        "Just checked the safety status of my personal portfolio site.",
        "Regular system updates and firewall configuration logs look clean.",
        "Checking if this domain is safe for a research assignment."
    ]
    
    labels = [
        "Phishing", "Phishing", "Phishing",
        "Malware", "Malware", "Malware",
        "Scam", "Scam", "Scam",
        "Ransomware", "Ransomware", "Ransomware",
        "Fake Banking", "Fake Banking", "Fake Banking",
        "Fake UPI", "Fake UPI", "Fake UPI",
        "Botnet", "Botnet", "Botnet",
        "Spam", "Spam", "Spam",
        "Unknown", "Unknown", "Unknown"
    ]
    
    # Train vectorizer and model
    vectorizer = TfidfVectorizer(stop_words='english', min_df=1)
    X = vectorizer.fit_transform(texts)
    
    model = LogisticRegression(random_state=42, C=2.0)
    model.fit(X, labels)
    
    # Save both
    joblib.dump(model, MODEL_PATH)
    joblib.dump(vectorizer, VEC_PATH)
    print(f"NLP model saved to {MODEL_PATH}")
    return model, vectorizer

# Load or auto-train
if os.path.exists(MODEL_PATH) and os.path.exists(VEC_PATH):
    try:
        nlp_model = joblib.load(MODEL_PATH)
        nlp_vectorizer = joblib.load(VEC_PATH)
    except Exception:
        nlp_model, nlp_vectorizer = train_and_save_nlp_model()
else:
    nlp_model, nlp_vectorizer = train_and_save_nlp_model()

def classify_description(text: str) -> dict:
    """Classify a threat description using the trained NLP model."""
    if not text or len(text.strip()) < 5:
        return {"category": "Unknown", "confidence": 1.0}
        
    # Transform
    vec = nlp_vectorizer.transform([text])
    
    # Predict
    prob = nlp_model.predict_proba(vec)[0]
    best_idx = np.argmax(prob)
    category = nlp_model.classes_[best_idx]
    confidence = float(prob[best_idx])
    
    return {
        "category": category,
        "confidence": round(confidence, 4)
    }
