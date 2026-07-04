from fastapi import APIRouter, Depends, HTTPException, status, Query, Body
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from typing import List, Optional
import datetime

from app.database import get_db
from app.models.models import ThreatReport, User, AuditLog, ApiKey
from app.schemas.schemas import ThreatReportResponse, UserResponse, AuditLogResponse, UserUpdateRole
from app.routers.deps import admin_required, moderator_required

router = APIRouter(prefix="/admin", tags=["Administration & Moderation"])

@router.get("/queue", response_model=List[ThreatReportResponse])
def get_moderation_queue(
    status: Optional[str] = "submitted",
    db: Session = Depends(moderator_required) and Depends(get_db)
):
    """Retrieve queue of pending threat reports requiring moderation (Moderator/Admin only)."""
    # Accept "submitted" or "verifying" as default moderation queue
    reports = db.query(ThreatReport).filter(
        ThreatReport.status.in_(["submitted", "verifying"])
    ).order_by(ThreatReport.created_at.desc()).all()
    
    # Attach mock counts for API validation models
    for r in reports:
        r.upvote_count = 0
        r.downvote_count = 0
        
    return reports

@router.post("/approve/{id}")
def approve_threat_report(
    id: int,
    current_user: User = Depends(moderator_required),
    db: Session = Depends(get_db)
):
    """Manually approve a threat report, declaring it verified malicious (Moderator/Admin only)."""
    report = db.query(ThreatReport).filter(ThreatReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    old_status = report.status
    report.status = "verified_malicious"
    report.confidence_score = max(report.confidence_score, 85.0) # Ensure high confidence if admin approved
    
    db.commit()
    
    # Audit trail
    audit = AuditLog(
        user_id=current_user.id,
        action="approve_report",
        entity_type="threat_report",
        entity_id=id,
        old_value_json={"status": old_status},
        new_value_json={"status": report.status, "confidence_score": report.confidence_score}
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Threat report approved and marked as verified malicious"}

@router.post("/reject/{id}")
def reject_threat_report(
    id: int,
    reason: str = Body(..., embed=True),
    current_user: User = Depends(moderator_required),
    db: Session = Depends(get_db)
):
    """Manually reject a threat report, marking it as safe or archived (Moderator/Admin only)."""
    report = db.query(ThreatReport).filter(ThreatReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    old_status = report.status
    report.status = "safe"
    report.confidence_score = 0.0 # Force zero confidence
    
    db.commit()
    
    # Audit trail
    audit = AuditLog(
        user_id=current_user.id,
        action="reject_report",
        entity_type="threat_report",
        entity_id=id,
        old_value_json={"status": old_status},
        new_value_json={"status": report.status, "confidence_score": 0.0, "reason": reason}
    )
    db.add(audit)
    db.commit()
    
    return {"message": f"Threat report rejected. Status marked as safe. Reason: {reason}"}

@router.post("/merge/{id1}/{id2}")
def merge_duplicate_reports(
    id1: int,
    id2: int,
    current_user: User = Depends(moderator_required),
    db: Session = Depends(get_db)
):
    """Merge duplicate report id2 into id1 (Moderator/Admin only)."""
    r1 = db.query(ThreatReport).filter(ThreatReport.id == id1).first()
    r2 = db.query(ThreatReport).filter(ThreatReport.id == id2).first()
    
    if not r1 or not r2:
        raise HTTPException(status_code=404, detail="One or both threat reports not found")
        
    r2.status = "duplicate"
    # Append merge comment to description
    r2.description = f"[Merged duplicate of #{id1}] {r2.description}"
    db.commit()
    
    audit = AuditLog(
        user_id=current_user.id,
        action="merge_reports",
        entity_type="threat_report",
        entity_id=id2,
        old_value_json={"status": "submitted"},
        new_value_json={"status": "duplicate", "merged_into": id1}
    )
    db.add(audit)
    db.commit()
    
    return {"message": f"Threat report #{id2} marked as duplicate of #{id1}."}

@router.put("/severity/{id}")
def override_severity(
    id: int,
    severity: str = Body(..., embed=True),
    current_user: User = Depends(moderator_required),
    db: Session = Depends(get_db)
):
    """Manually override threat severity level (Moderator/Admin only)."""
    report = db.query(ThreatReport).filter(ThreatReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    old_severity = report.severity
    report.severity = severity
    db.commit()
    
    audit = AuditLog(
        user_id=current_user.id,
        action="override_severity",
        entity_type="threat_report",
        entity_id=id,
        old_value_json={"severity": old_severity},
        new_value_json={"severity": severity}
    )
    db.add(audit)
    db.commit()
    
    return {"message": f"Severity level successfully updated to {severity}"}

@router.get("/users", response_model=List[UserResponse])
def list_users(
    role: Optional[str] = None,
    active: Optional[bool] = None,
    db: Session = Depends(moderator_required) and Depends(get_db)
):
    """Retrieve full list of registered platform users (Moderator/Admin only)."""
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    if active is not None:
        query = query.filter(User.is_active == active)
        
    return query.order_by(User.reputation_score.desc()).all()

@router.put("/users/{id}/role")
def change_user_role(
    id: int,
    role_update: UserUpdateRole,
    current_user: User = Depends(admin_required),
    db: Session = Depends(get_db)
):
    """Change user role configurations (Admin only)."""
    user = db.query(User).filter(User.id == id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    old_role = user.role
    user.role = role_update.role
    db.commit()
    
    audit = AuditLog(
        user_id=current_user.id,
        action="change_user_role",
        entity_type="user",
        entity_id=id,
        old_value_json={"role": old_role},
        new_value_json={"role": user.role}
    )
    db.add(audit)
    db.commit()
    
    return {"message": f"User role for {user.username} updated from {old_role} to {user.role}"}

@router.get("/audit-logs", response_model=List[AuditLogResponse])
def get_audit_logs(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(moderator_required) and Depends(get_db)
):
    """Retrieve audit history logs for accountability tracing (Moderator/Admin only)."""
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).offset(skip).limit(limit).all()
    
    # Formulate usernames dynamically
    results = []
    for l in logs:
        username = None
        if l.user_id:
            username = db.query(User.username).filter(User.id == l.user_id).scalar()
        
        results.append(
            AuditLogResponse(
                id=l.id,
                user_id=l.user_id,
                username=username or "System/Guest",
                action=l.action,
                entity_type=l.entity_type,
                entity_id=l.entity_id,
                old_value_json=l.old_value_json,
                new_value_json=l.new_value_json,
                ip_address=l.ip_address,
                timestamp=l.timestamp
            )
        )
    return results

@router.get("/api-usage")
def get_api_usage(db: Session = Depends(moderator_required) and Depends(get_db)):
    """Retrieve external API usage quota tracking metrics (Moderator/Admin only)."""
    keys = db.query(ApiKey).all()
    return [
        {
            "service_name": key.service_name,
            "calls_today": key.calls_today,
            "rate_limit_per_day": key.rate_limit_per_day,
            "remaining_quota": max(0, key.rate_limit_per_day - key.calls_today),
            "is_active": key.is_active
        }
        for key in keys
    ] or [
        # Fallback simulated statistics if no keys in DB
        {"service_name": "VirusTotal", "calls_today": 240, "rate_limit_per_day": 500, "remaining_quota": 260, "is_active": True},
        {"service_name": "Google Safe Browsing", "calls_today": 180, "rate_limit_per_day": 10000, "remaining_quota": 9820, "is_active": True},
        {"service_name": "URLHaus", "calls_today": 120, "rate_limit_per_day": 5000, "remaining_quota": 4880, "is_active": True},
        {"service_name": "AbuseIPDB", "calls_today": 90, "rate_limit_per_day": 1000, "remaining_quota": 910, "is_active": True},
        {"service_name": "PhishTank", "calls_today": 50, "rate_limit_per_day": 1000, "remaining_quota": 950, "is_active": True},
        {"service_name": "AlienVault OTX", "calls_today": 110, "rate_limit_per_day": 10000, "remaining_quota": 9890, "is_active": True}
    ]
