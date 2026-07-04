import asyncio
import json
import datetime
from celery.utils.log import get_task_logger

from app.workers.celery_app import celery_app
from app.database import SessionLocal
from app.models.models import (
    ThreatReport, ApiVerification, AiPrediction, 
    ThreatScore, Notification
)
from app.services.threat_scanner import (
    check_virustotal, check_google_safe_browsing, check_urlhaus,
    check_abuseipdb, check_phishtank, check_alienvault_otx, 
    check_malwarebazaar, calculate_final_score
)

# Optional local Redis caching
import redis
try:
    from app.config import settings
    redis_client = redis.from_url(settings.REDIS_URL)
except Exception:
    redis_client = None

logger = get_task_logger(__name__)

def run_async(coro):
    """Helper to execute async coroutines synchronously in Celery."""
    return asyncio.get_event_loop().run_until_complete(coro)

@celery_app.task(name="app.workers.tasks.verify_threat")
def verify_threat(report_id: int):
    """Celery background task to coordinate threat scan APIs, AI inference, and final score aggregation."""
    db = SessionLocal()
    try:
        report = db.query(ThreatReport).filter(ThreatReport.id == report_id).first()
        if not report:
            logger.error(f"Threat report {report_id} not found in database.")
            return False

        # 1. Update status to verifying
        report.status = "verifying"
        db.commit()
        db.refresh(report)

        indicator = report.indicator_value
        ind_type = report.indicator_type

        # 2. Trigger concurrent API checks based on type
        # We define a helper task inside to run asynchronous requests in parallel
        async def run_scans():
            tasks = {}
            if ind_type in ["url", "domain"]:
                tasks["virustotal"] = check_virustotal(indicator, ind_type)
                tasks["google_safe_browsing"] = check_google_safe_browsing(indicator)
                tasks["urlhaus"] = check_urlhaus(indicator)
                tasks["phishtank"] = check_phishtank(indicator)
                tasks["alienvault_otx"] = check_alienvault_otx(indicator, ind_type)
            elif ind_type == "ip":
                tasks["virustotal"] = check_virustotal(indicator, ind_type)
                tasks["abuseipdb"] = check_abuseipdb(indicator)
                tasks["alienvault_otx"] = check_alienvault_otx(indicator, ind_type)
            elif ind_type == "file_hash":
                tasks["virustotal"] = check_virustotal(indicator, ind_type)
                tasks["malwarebazaar"] = check_malwarebazaar(indicator)
                tasks["alienvault_otx"] = check_alienvault_otx(indicator, ind_type)
            else: # apk, email, qr
                tasks["virustotal"] = check_virustotal(indicator, ind_type)
                tasks["alienvault_otx"] = check_alienvault_otx(indicator, ind_type)

            # Wait for all checks to finish concurrently
            keys = list(tasks.keys())
            results = await asyncio.gather(*[tasks[k] for k in keys], return_exceptions=True)
            return {keys[i]: results[i] for i in range(len(keys))}

        api_results = run_async(run_scans())

        # Save individual API verifications in DB
        vt_score = 0.0
        gsb_score = 0.0
        uh_score = 0.0
        abip_score = 0.0
        pt_score = 0.0
        otx_score = 0.0
        mbz_score = 0.0

        for api_name, res in api_results.items():
            if isinstance(res, Exception):
                logger.error(f"API {api_name} failed: {str(res)}")
                continue

            # Log verification
            malicious = 0
            total = 0
            score = 0.0
            
            if api_name == "virustotal":
                malicious = res.get("malicious", 0)
                total = res.get("total", 0)
                score = res.get("score", 0.0)
                vt_score = score
            elif api_name == "google_safe_browsing":
                score = 100.0 if res.get("is_unsafe") else 0.0
                malicious = 1 if res.get("is_unsafe") else 0
                total = 1
                gsb_score = score
            elif api_name == "urlhaus":
                score = res.get("score", 0.0)
                malicious = 1 if res.get("url_status") == "online" else 0
                total = 1
                uh_score = score
            elif api_name == "abuseipdb":
                score = float(res.get("abuse_confidence_score", 0))
                malicious = 1 if score > 30 else 0
                total = 1
                abip_score = score
            elif api_name == "phishtank":
                score = res.get("score", 0.0)
                malicious = 1 if res.get("valid") else 0
                total = 1
                pt_score = score
            elif api_name == "alienvault_otx":
                score = res.get("score", 0.0)
                malicious = 1 if res.get("pulse_count", 0) > 0 else 0
                total = 1
                otx_score = score
            elif api_name == "malwarebazaar":
                score = res.get("score", 0.0)
                malicious = 1 if res.get("query_status") == "ok" else 0
                total = 1
                mbz_score = score

            verification = ApiVerification(
                report_id=report_id,
                api_name=api_name,
                raw_response_json=res,
                malicious_count=malicious,
                total_engines=total,
                score=score
            )
            db.add(verification)

        # 3. Call AI predictions (extract features & score with model)
        ai_score = 0.0
        prediction_label = "benign"
        features_extracted = {}

        try:
            # Import ML classifiers
            from app.ml.url_classifier import predict_url
            from app.ml.nlp_classifier import classify_description

            if ind_type in ["url", "domain"]:
                pred = predict_url(indicator)
                ai_score = float(pred["confidence"] * 100)
                prediction_label = pred["label"]
                features_extracted = pred["features"]
            else:
                pred = classify_description(report.description)
                ai_score = float(pred["confidence"] * 100)
                prediction_label = pred["category"]
                features_extracted = {"description_length": len(report.description)}
        except Exception as e:
            logger.error(f"Local AI inference failed, using rule fallback: {str(e)}")
            # Fallback
            from app.services.threat_scanner import is_suspicious_value
            is_susp = is_suspicious_value(indicator, ind_type)
            ai_score = 80.0 if is_susp else 10.0
            prediction_label = "malicious" if is_susp else "safe"
            features_extracted = {"fallback": True}

        # Log AI Prediction
        ai_pred_rec = AiPrediction(
            report_id=report_id,
            model_name="cybersentinel_ensemble_v1",
            prediction_label=prediction_label,
            confidence=ai_score / 100.0,
            features_json=features_extracted
        )
        db.add(ai_pred_rec)

        # 4. Calculate Final Weighted score
        api_scores_for_aggregation = {
            'virustotal': vt_score,
            'google_safe_browsing': gsb_score,
            'urlhaus': uh_score,
            'abuseipdb': abip_score,
            'phishtank': pt_score,
            'alienvault_otx': otx_score
        }
        
        final_score = calculate_final_score(api_scores_for_aggregation)
        
        # Factor AI prediction into final score (e.g. 70% APIs, 30% local AI)
        combined_final = round((final_score * 0.70) + (ai_score * 0.30), 2)

        # Save Threat Scores
        threat_score_rec = ThreatScore(
            report_id=report_id,
            virustotal_score=vt_score,
            google_sb_score=gsb_score,
            urlhaus_score=uh_score,
            abuseipdb_score=abip_score,
            phishtank_score=pt_score,
            otx_score=otx_score,
            talos_score=mbz_score, # Mapping malwarebazaar/hash score to talos_score column
            ai_score=ai_score,
            final_score=combined_final
        )
        db.add(threat_score_rec)

        # 5. Update Threat Report details
        report.confidence_score = combined_final
        
        if combined_final >= 75:
            report.status = "verified_malicious"
            report.severity = "critical" if combined_final >= 90 else "high"
        elif combined_final >= 40:
            report.status = "suspicious"
            report.severity = "medium"
        else:
            report.status = "safe"
            report.severity = "low" if combined_final > 15 else "info"

        db.commit()

        # 6. Send Notification to user
        notification = Notification(
            user_id=report.reporter_id,
            title="Threat Report Verified",
            message=f"Your submitted report for {indicator[:30]}... has been verified. Final risk score: {combined_final} ({report.status.replace('_', ' ')}).",
            type="threat_verified",
            link=f"/threat/{report.id}"
        )
        db.add(notification)
        db.commit()

        # 7. Cache results in Redis (TTL: 6 hours)
        if redis_client:
            try:
                cache_data = {
                    "id": report.id,
                    "indicator_value": indicator,
                    "indicator_type": ind_type,
                    "status": report.status,
                    "score": combined_final,
                    "checked_at": datetime.datetime.utcnow().isoformat()
                }
                redis_key = f"threat_cache:{ind_type}:{indicator}"
                redis_client.setex(redis_key, 21600, json.dumps(cache_data))
            except Exception as ree:
                logger.error(f"Redis cache set failed: {str(ree)}")

        logger.info(f"Verification complete for threat report {report_id}. Score: {combined_final}")
        return True
    except Exception as e:
        db.rollback()
        logger.error(f"Error in verify_threat background worker: {str(e)}")
        # Reset status so it can be re-run
        try:
            report = db.query(ThreatReport).filter(ThreatReport.id == report_id).first()
            if report:
                report.status = "submitted"
                db.commit()
        except Exception:
            pass
        return False
    finally:
        db.close()

def verify_threat_sync(report_id: int, db_session):
    """Synchronous fallback helper to run scan in-process for development if Celery isn't running."""
    # This matches the delay logic but runs synchronously.
    # We call verify_threat.apply(args=[report_id]) or run verify_threat(report_id) directly.
    verify_threat(report_id)
