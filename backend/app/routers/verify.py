from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.models import ThreatReport, ApiVerification, AuditLog
from app.schemas.schemas import ApiVerificationResponse
from app.routers.deps import get_current_user, moderator_required

router = APIRouter(prefix="/verify", tags=["Threat Verification"])

@router.get("/{report_id}", response_model=List[ApiVerificationResponse])
def get_verification_status(report_id: int, db: Session = Depends(get_db)):
    """Retrieve check results and API verification records for a specific threat report."""
    report = db.query(ThreatReport).filter(ThreatReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    verifications = db.query(ApiVerification).filter(
        ApiVerification.report_id == report_id
    ).all()
    
    return verifications

@router.post("/manual/{report_id}")
def manual_reverify(
    report_id: int,
    current_user = Depends(moderator_required),
    db: Session = Depends(get_db)
):
    """Manually force re-verification scan of a threat report (Moderator/Admin only)."""
    report = db.query(ThreatReport).filter(ThreatReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    # Set status back to verifying
    report.status = "verifying"
    db.commit()
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="manual_reverification",
        entity_type="threat_report",
        entity_id=report_id
    )
    db.add(audit)
    db.commit()
    
    # Trigger Celery verification task
    try:
        from app.workers.tasks import verify_threat
        verify_threat.delay(report_id)
    except Exception as e:
        # Fallback to sync for local development
        from app.workers.tasks import verify_threat_sync
        verify_threat_sync(report_id, db)
        
    return {"message": "Manual re-verification triggered successfully"}
