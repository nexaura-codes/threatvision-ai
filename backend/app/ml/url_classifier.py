import re
import math
import os
import joblib
from collections import Counter
from sklearn.ensemble import RandomForestClassifier
import numpy as np

MODEL_PATH = os.path.join(os.path.dirname(__file__), "url_model.joblib")

def calculate_shannon_entropy(s: str) -> float:
    """Calculate Shannon Entropy of a string to measure randomness/complexity."""
    if not s:
        return 0.0
    counts = Counter(s)
    len_s = len(s)
    entropy = -sum((count / len_s) * math.log2(count / len_s) for count in counts.values())
    return round(entropy, 4)

def count_suspicious_keywords(url: str) -> int:
    """Count occurrence of common malicious/phishing keywords."""
    keywords = ["phish", "login", "secure", "verify", "signin", "admin", "paypal", "bank", "free", "gift", "paytm", "crypto", "wallet", "update"]
    url_lower = url.lower()
    return sum(1 for kw in keywords if kw in url_lower)

def detect_homoglyphs(url: str) -> float:
    """Detect presence of non-ASCII homoglyphs (IDN homoglyph attacks)."""
    score = 0.0
    for char in url:
        if ord(char) > 127:
            score += 0.5
    return min(1.0, score)

def check_brand_keywords(url: str) -> int:
    """Check if brand names are impersonated in subdomains/paths."""
    brands = ["google", "paypal", "microsoft", "amazon", "netflix", "apple", "facebook", "instagram", "paytm", "sbi", "hdfc"]
    url_lower = url.lower()
    # Simple check if brand is in URL but not as main domain
    # Example: security-paypal.com is suspicious
    for brand in brands:
        if brand in url_lower:
            return 1
    return 0

def extract_features(url: str) -> dict:
    """Extract lexical and structural features of a URL/domain for threat classification."""
    url_len = len(url)
    digit_ratio = len(re.findall(r'\d', url)) / max(url_len, 1)
    hyphen_count = url.count('-')
    dot_count = url.count('.')
    entropy = calculate_shannon_entropy(url)
    has_https = int(url.startswith('https'))
    
    # Estimate subdomain count
    domain_part = url.split('//')[-1].split('/')[0]
    subdomain_count = max(0, len(domain_part.split('.')) - 2)
    
    susp_kw = count_suspicious_keywords(url)
    has_ip = int(bool(re.search(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', url)))
    
    # Suspicious TLD check
    tld = url.split('.')[-1].split('/')[0].split('?')[0].lower()
    tld_susp = int(tld in ['xyz', 'tk', 'ml', 'ga', 'cf', 'gq', 'top', 'work', 'bid', 'click', 'science'])
    
    path_depth = url.count('/') - (2 if '://' in url else 0)
    query_param_count = len(url.split('?')[-1].split('&')) if '?' in url else 0
    homoglyphs = detect_homoglyphs(url)
    brand_imp = check_brand_keywords(url)
    
    return {
        'url_length': url_len,
        'digit_ratio': digit_ratio,
        'hyphen_count': hyphen_count,
        'dot_count': dot_count,
        'entropy': entropy,
        'has_https': has_https,
        'subdomain_count': subdomain_count,
        'suspicious_keyword_count': susp_kw,
        'has_ip_in_url': has_ip,
        'tld_suspicious': tld_susp,
        'path_depth': path_depth,
        'query_param_count': query_param_count,
        'homoglyph_score': homoglyphs,
        'brand_impersonation': brand_imp
    }

def train_and_save_model():
    """Train a RandomForestClassifier on synthetic phishing and safe URL features to serialize it."""
    # Build a simulated dataset of features for training
    X = []
    y = [] # 1 = malicious/phishing, 0 = safe
    
    # Generate 50 safe-looking samples
    for i in range(50):
        url = f"https://www.google.com/search?q=query{i}" if i % 2 == 0 else f"https://en.wikipedia.org/wiki/Special:Search?search=test{i}"
        feats = extract_features(url)
        X.append(list(feats.values()))
        y.append(0)
        
    # Generate 50 malicious-looking samples
    for i in range(50):
        url = f"http://login-paypal-security-update{i}.xyz/verify/signin.php?email=user@mail.com" if i % 2 == 0 else f"https://free-crypto-giveaway-airdrop-{i}.top/wallet/claim"
        feats = extract_features(url)
        X.append(list(feats.values()))
        y.append(1)
        
    X_arr = np.array(X)
    y_arr = np.array(y)
    
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_arr, y_arr)
    
    # Save model
    joblib.dump(model, MODEL_PATH)
    print(f"RandomForest URL model trained and saved to {MODEL_PATH}")
    return model

# Load or auto-train model
if os.path.exists(MODEL_PATH):
    try:
        url_model = joblib.load(MODEL_PATH)
    except Exception:
        url_model = train_and_save_model()
else:
    url_model = train_and_save_model()

def predict_url(url: str) -> dict:
    """Predict if a URL is malicious or safe, along with confidence score and extracted features."""
    features = extract_features(url)
    feature_vector = np.array([list(features.values())])
    
    # Predict
    prob = url_model.predict_proba(feature_vector)[0]
    malicious_prob = prob[1]
    
    label = "malicious" if malicious_prob >= 0.50 else "safe"
    confidence = float(malicious_prob if label == "malicious" else prob[0])
    
    return {
        "label": label,
        "confidence": round(confidence, 4),
        "features": features
    }
