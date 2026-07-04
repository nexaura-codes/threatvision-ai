import httpx
import asyncio
import re
from typing import Any, Tuple
from app.config import settings

# Helper to check if string looks suspicious to simulate mock API hits when keys are missing
def is_suspicious_value(indicator: str, indicator_type: str) -> bool:
    indicator_lower = indicator.lower()
    if indicator_type == "url":
        suspicious_keywords = ["phish", "login", "bank", "secure", "update", "verify", "signin", "wp-admin", "ebay", "paypal", "free-gift", "paytm", "crypto"]
        return any(kw in indicator_lower for kw in suspicious_keywords) or len(indicator) > 80
    elif indicator_type == "domain":
        return any(kw in indicator_lower for kw in ["phish", "hack", "malware", "secure-sign", "login-auth", "payment-update"]) or indicator_lower.endswith((".xyz", ".tk", ".ml", ".ga", ".cf", ".gq"))
    elif indicator_type == "ip":
        # Simulate local range as safe, others suspicious if ends in odd numbers
        return not (indicator.startswith("192.168") or indicator.startswith("10.") or indicator.startswith("127."))
    elif indicator_type == "file_hash":
        # Simulate MD5/SHA256 ending in zeros or letters as suspicious
        return len(indicator) in [32, 64] and any(c.isdigit() and int(c) % 2 == 0 for c in indicator[-3:])
    elif indicator_type == "email":
        return any(kw in indicator_lower for kw in ["support", "admin", "service", "billing", "security", "alert"]) and "@" in indicator_lower
    return False

# VirusTotal Scanner
async def check_virustotal(indicator: str, indicator_type: str) -> dict:
    """VirusTotal v3 scan API."""
    if not settings.VIRUSTOTAL_API_KEY or settings.VIRUSTOTAL_API_KEY == "your_virustotal_key_here":
        # Mock Response
        is_bad = is_suspicious_value(indicator, indicator_type)
        return {
            "score": 85.0 if is_bad else 0.0,
            "malicious": 12 if is_bad else 0,
            "total": 75,
            "categories": ["phishing", "malicious"] if is_bad else []
        }

    headers = {"x-apikey": settings.VIRUSTOTAL_API_KEY}
    # Translate type
    vt_type = "urls"
    if indicator_type == "ip":
        vt_type = "ip_addresses"
    elif indicator_type == "domain":
        vt_type = "domains"
    elif indicator_type == "file_hash":
        vt_type = "files"

    url = f"https://www.virustotal.com/api/v3/{vt_type}"
    if vt_type == "urls":
        data = {"url": indicator}
        async with httpx.AsyncClient() as client:
            try:
                # Url lookup requires posting it first to get an ID or using base64 encoded URL
                import base64
                url_id = base64.urlsafe_b64encode(indicator.encode()).decode().strip("=")
                res = await client.get(f"https://www.virustotal.com/api/v3/urls/{url_id}", headers=headers, timeout=10.0)
                if res.status_code == 200:
                    stats = res.json()["data"]["attributes"]["last_analysis_stats"]
                    mal = stats.get("malicious", 0)
                    total = sum(stats.values())
                    score = (mal / max(total, 1)) * 100
                    return {"score": score, "malicious": mal, "total": total, "categories": []}
            except Exception:
                pass
    else:
        async with httpx.AsyncClient() as client:
            try:
                res = await client.get(f"{url}/{indicator}", headers=headers, timeout=10.0)
                if res.status_code == 200:
                    stats = res.json()["data"]["attributes"]["last_analysis_stats"]
                    mal = stats.get("malicious", 0)
                    total = sum(stats.values())
                    score = (mal / max(total, 1)) * 100
                    return {"score": score, "malicious": mal, "total": total, "categories": []}
            except Exception:
                pass

    # Fallback default
    return {"score": 0.0, "malicious": 0, "total": 0, "categories": []}

# Google Safe Browsing Scanner
async def check_google_safe_browsing(url: str) -> dict:
    """Google Safe Browsing v4 Threat Finder lookup."""
    if not settings.GOOGLE_SAFE_BROWSING_API_KEY or settings.GOOGLE_SAFE_BROWSING_API_KEY == "your_google_sb_key_here":
        is_bad = is_suspicious_value(url, "url")
        return {
            "is_unsafe": is_bad,
            "threat_types": ["SOCIAL_ENGINEERING"] if is_bad else []
        }

    api_url = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={settings.GOOGLE_SAFE_BROWSING_API_KEY}"
    body = {
        "client": {"clientId": "cybersentinel", "clientVersion": "1.0.0"},
        "threatInfo": {
            "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": url}]
        }
    }

    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(api_url, json=body, timeout=10.0)
            if res.status_code == 200:
                data = res.json()
                matches = data.get("matches", [])
                if matches:
                    return {
                        "is_unsafe": True,
                        "threat_types": [m["threatType"] for m in matches]
                    }
        except Exception:
            pass

    return {"is_unsafe": False, "threat_types": []}

# URLHaus API Scanner
async def check_urlhaus(url: str) -> dict:
    """URLHaus domain/URL lookup."""
    # URLHaus does not require an API key for query
    api_url = "https://urlhaus-api.abuse.ch/v1/url/"
    
    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(api_url, data={"url": url}, timeout=10.0)
            if res.status_code == 200:
                data = res.json()
                if data.get("query_status") == "ok":
                    status = data.get("url_status")
                    return {
                        "query_status": "ok",
                        "url_status": status,
                        "tags": data.get("tags", []),
                        "threat": data.get("threat", ""),
                        "score": 100.0 if status == "online" else 50.0
                    }
        except Exception:
            pass

    # Mock fallback
    is_bad = is_suspicious_value(url, "url")
    return {
        "query_status": "mock",
        "url_status": "online" if is_bad else "offline",
        "tags": ["phishing", "malware"] if is_bad else [],
        "threat": "phishing" if is_bad else "",
        "score": 90.0 if is_bad else 0.0
    }

# AbuseIPDB API Scanner
async def check_abuseipdb(ip: str) -> dict:
    """AbuseIPDB IP address reputation scan."""
    if not settings.ABUSEIPDB_API_KEY or settings.ABUSEIPDB_API_KEY == "your_abuseipdb_key_here":
        is_bad = is_suspicious_value(ip, "ip")
        return {
            "abuse_confidence_score": 95 if is_bad else 0,
            "total_reports": 240 if is_bad else 0,
            "country_code": "US" if is_bad else "IN",
            "isp": "Amazon Technologies Inc." if is_bad else "Local ISP",
            "domain": "amazonaws.com" if is_bad else "local.net"
        }

    headers = {
        "Key": settings.ABUSEIPDB_API_KEY,
        "Accept": "application/json"
    }
    params = {"ipAddress": ip, "maxAgeInDays": 90, "verbose": True}
    api_url = "https://api.abuseipdb.com/api/v2/check"

    async with httpx.AsyncClient() as client:
        try:
            res = await client.get(api_url, headers=headers, params=params, timeout=10.0)
            if res.status_code == 200:
                data = res.json()["data"]
                return {
                    "abuse_confidence_score": data.get("abuseConfidenceScore", 0),
                    "total_reports": data.get("totalReports", 0),
                    "country_code": data.get("countryCode", "US"),
                    "isp": data.get("isp", ""),
                    "domain": data.get("domain", "")
                }
        except Exception:
            pass

    return {"abuse_confidence_score": 0, "total_reports": 0, "country_code": "US", "isp": "", "domain": ""}

# PhishTank API Scanner
async def check_phishtank(url: str) -> dict:
    """PhishTank check URL."""
    # PhishTank has a public verification endpoint
    api_url = "https://checkurl.phishtank.com/checkurl/"
    data = {
        "url": url,
        "format": "json"
    }
    if settings.PHISHTANK_API_KEY and settings.PHISHTANK_API_KEY != "your_phishtank_key_here":
        data["app_key"] = settings.PHISHTANK_API_KEY

    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(api_url, data=data, timeout=10.0)
            if res.status_code == 200:
                resp_data = res.json()
                results = resp_data.get("results", {})
                return {
                    "in_database": results.get("in_database", False),
                    "verified": results.get("verified", False),
                    "valid": results.get("valid", False),
                    "score": 100.0 if results.get("valid") and results.get("verified") else 0.0
                }
        except Exception:
            pass

    # Mock fallback
    is_bad = is_suspicious_value(url, "url")
    return {
        "in_database": is_bad,
        "verified": is_bad,
        "valid": is_bad,
        "score": 100.0 if is_bad else 0.0
    }

# AlienVault OTX API Scanner
async def check_alienvault_otx(indicator: str, indicator_type: str) -> dict:
    """AlienVault OTX reputation check."""
    if not settings.ALIENVAULT_OTX_API_KEY or settings.ALIENVAULT_OTX_API_KEY == "your_alienvault_otx_key_here":
        is_bad = is_suspicious_value(indicator, indicator_type)
        return {
            "pulse_count": 8 if is_bad else 0,
            "reputation": 4 if is_bad else 0,
            "malware_families": ["Emotet"] if is_bad else [],
            "tags": ["phish", "trojan"] if is_bad else [],
            "score": 80.0 if is_bad else 0.0
        }

    headers = {"X-OTX-API-KEY": settings.ALIENVAULT_OTX_API_KEY}
    otx_type = "url"
    if indicator_type == "ip":
        otx_type = "IPv4"
    elif indicator_type == "domain":
        otx_type = "domain"
    elif indicator_type == "file_hash":
        otx_type = "file"

    api_url = f"https://otx.alienvault.com/api/v1/indicators/{otx_type}/{indicator}/general"
    
    async with httpx.AsyncClient() as client:
        try:
            res = await client.get(api_url, headers=headers, timeout=10.0)
            if res.status_code == 200:
                data = res.json()
                pulse_info = data.get("pulse_info", {})
                pulses = pulse_info.get("pulses", [])
                reputation = data.get("reputation", 0)
                return {
                    "pulse_count": len(pulses),
                    "reputation": reputation,
                    "malware_families": list(set([family for p in pulses for family in p.get("malware_families", [])])),
                    "tags": list(set([tag for p in pulses for tag in p.get("tags", [])])),
                    "score": min(100.0, len(pulses) * 10.0 + reputation * 15.0)
                }
        except Exception:
            pass

    return {"pulse_count": 0, "reputation": 0, "malware_families": [], "tags": [], "score": 0.0}

# MalwareBazaar API Scanner (Checks hashes)
async def check_malwarebazaar(file_hash: str) -> dict:
    """MalwareBazaar file hash reputation scan."""
    api_url = "https://mb-api.abuse.ch/api/v1/"
    body = {
        "query": "get_info",
        "hash": file_hash
    }
    
    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(api_url, data=body, timeout=10.0)
            if res.status_code == 200:
                data = res.json()
                if data.get("query_status") == "ok":
                    info = data.get("data", [{}])[0]
                    return {
                        "query_status": "ok",
                        "file_type": info.get("file_type", ""),
                        "signature": info.get("signature", ""),
                        "tags": info.get("tags", []),
                        "score": 100.0
                    }
        except Exception:
            pass

    # Mock fallback
    is_bad = is_suspicious_value(file_hash, "file_hash")
    return {
        "query_status": "mock",
        "file_type": "exe" if is_bad else "",
        "signature": "CobaltStrike" if is_bad else "",
        "tags": ["malware", "ransomware"] if is_bad else [],
        "score": 95.0 if is_bad else 0.0
    }

# Score aggregation logic
def calculate_final_score(api_results: dict) -> float:
    """Calculate the final threat intelligence score using weighted averages."""
    weights = {
        'virustotal': settings.WEIGHT_VIRUSTOTAL,
        'google_safe_browsing': settings.WEIGHT_GOOGLE_SAFE_BROWSING,
        'urlhaus': settings.WEIGHT_URLHAUS,
        'abuseipdb': settings.WEIGHT_ABUSEIPDB,
        'phishtank': settings.WEIGHT_PHISHTANK,
        'alienvault_otx': settings.WEIGHT_ALIENVAULT_OTX,
    }
    
    total_weight = 0.0
    weighted_sum = 0.0
    
    for api, score in api_results.items():
        if api in weights:
            weighted_sum += score * weights[api]
            total_weight += weights[api]
            
    if total_weight == 0.0:
        return 0.0
        
    # Redistribute weight if some APIs were skipped
    final_score = weighted_sum / total_weight
    return round(final_score, 2)
