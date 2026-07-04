from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, func
from typing import List, Optional
import datetime

from app.database import get_db
from app.models.models import (
    ThreatReport, User, CommunityVote, Comment, Bookmark, 
    AuditLog, Notification, ThreatScore, ThreatEvidence
)
from app.schemas.schemas import (
    ThreatReportCreate, ThreatReportResponse, ThreatReportBriefResponse,
    VoteRequest, CommentCreate, CommentResponse
)
from app.routers.deps import (
    get_current_user, moderator_required, admin_required
)

router = APIRouter(prefix="/threats", tags=["Threat Intelligence"])

@router.post("/report", response_model=dict, status_code=status.HTTP_201_CREATED)
def report_threat(
    report_in: ThreatReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Submit a threat indicator and trigger background validation."""
    # Create the report
    new_report = ThreatReport(
        reporter_id=current_user.id,
        indicator_value=report_in.indicator_value,
        indicator_type=report_in.indicator_type,
        description=report_in.description,
        category=report_in.category,
        severity=report_in.severity,
        status="submitted",
        confidence_score=0.0
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="create_report",
        entity_type="threat_report",
        entity_id=new_report.id
    )
    db.add(audit)
    db.commit()
    
    # Trigger Celery background verification task
    try:
        from app.workers.tasks import verify_threat
        verify_threat.delay(new_report.id)
    except Exception as e:
        # Fallback if celery is not connected: log error, background worker will pick up or check manually
        print(f"Failed to enqueue Celery task: {str(e)}")
        # For development / testing, we can optionally run it synchronously
        # from app.workers.tasks import verify_threat_sync
        # verify_threat_sync(new_report.id, db)
        
    return {"message": "Threat report submitted successfully", "report_id": new_report.id}

@router.get("/", response_model=List[ThreatReportResponse])
def get_threats(
    status: Optional[str] = None,
    type: Optional[str] = None,
    category: Optional[str] = None,
    severity: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    """Retrieve threats feed with pagination and filters."""
    query = db.query(ThreatReport)
    
    # Apply filters
    if status:
        query = query.filter(ThreatReport.status == status)
    if type:
        query = query.filter(ThreatReport.indicator_type == type)
    if category:
        query = query.filter(ThreatReport.category == category)
    if severity:
        query = query.filter(ThreatReport.severity == severity)
        
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                ThreatReport.indicator_value.ilike(search_filter),
                ThreatReport.description.ilike(search_filter)
            )
        )
        
    # Order by newest
    query = query.order_by(ThreatReport.created_at.desc())
    reports = query.offset(skip).limit(limit).all()
    
    # Populate extra attributes (votes count, bookmark state, etc.)
    result = []
    for r in reports:
        # Fetch counts
        upvotes = db.query(CommunityVote).filter(
            CommunityVote.report_id == r.id, CommunityVote.vote_type == "upvote"
        ).count()
        downvotes = db.query(CommunityVote).filter(
            CommunityVote.report_id == r.id, CommunityVote.vote_type == "downvote"
        ).count()
        
        # Attach dynamic fields (FastAPI handles validation via response_model)
        r_dict = r
        r_dict.upvote_count = upvotes
        r_dict.downvote_count = downvotes
        result.append(r_dict)
        
    return result

@router.get("/search", response_model=List[ThreatReportResponse])
def search_threats(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """Full-text search across threat indicators and descriptions."""
    search_filter = f"%{q}%"
    reports = db.query(ThreatReport).filter(
        or_(
            ThreatReport.indicator_value.ilike(search_filter),
            ThreatReport.description.ilike(search_filter)
        )
    ).limit(50).all()
    
    for r in reports:
        r.upvote_count = db.query(CommunityVote).filter(
            CommunityVote.report_id == r.id, CommunityVote.vote_type == "upvote"
        ).count()
        r.downvote_count = db.query(CommunityVote).filter(
            CommunityVote.report_id == r.id, CommunityVote.vote_type == "downvote"
        ).count()
        
    return reports

@router.get("/{id}", response_model=ThreatReportResponse)
def get_threat_detail(id: int, current_user: Optional[User] = Depends(get_current_user), db: Session = Depends(get_db)):
    """Fetch complete details of a specific threat report."""
    report = db.query(ThreatReport).filter(ThreatReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    # Increment view count
    report.view_count += 1
    db.commit()
    db.refresh(report)
    
    # Calculate votes
    upvotes = db.query(CommunityVote).filter(
        CommunityVote.report_id == id, CommunityVote.vote_type == "upvote"
    ).count()
    downvotes = db.query(CommunityVote).filter(
        CommunityVote.report_id == id, CommunityVote.vote_type == "downvote"
    ).count()
    
    # User's vote and bookmark state
    user_vote = None
    is_bookmarked = False
    
    if current_user:
        vote_rec = db.query(CommunityVote).filter(
            CommunityVote.report_id == id, CommunityVote.user_id == current_user.id
        ).first()
        if vote_rec:
            user_vote = vote_rec.vote_type
            
        bookmark_rec = db.query(Bookmark).filter(
            Bookmark.report_id == id, Bookmark.user_id == current_user.id
        ).first()
        is_bookmarked = bookmark_rec is not None
        
    report.upvote_count = upvotes
    report.downvote_count = downvotes
    report.user_vote = user_vote
    report.is_bookmarked = is_bookmarked
    
    return report

@router.put("/{id}", response_model=ThreatReportResponse)
def update_threat_report(
    id: int,
    report_in: ThreatReportCreate,
    current_user: User = Depends(moderator_required),
    db: Session = Depends(get_db)
):
    """Update threat report configuration (Moderator/Admin only)."""
    report = db.query(ThreatReport).filter(ThreatReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    # Record old values for audit
    old_values = {
        "indicator_value": report.indicator_value,
        "indicator_type": report.indicator_type,
        "description": report.description,
        "category": report.category,
        "severity": report.severity
    }
    
    # Update fields
    report.indicator_value = report_in.indicator_value
    report.indicator_type = report_in.indicator_type
    report.description = report_in.description
    report.category = report_in.category
    report.severity = report_in.severity
    
    db.commit()
    db.refresh(report)
    
    # Log audit
    audit = AuditLog(
        user_id=current_user.id,
        action="update_report",
        entity_type="threat_report",
        entity_id=report.id,
        old_value_json=old_values,
        new_value_json={
            "indicator_value": report.indicator_value,
            "indicator_type": report.indicator_type,
            "description": report.description,
            "category": report.category,
            "severity": report.severity
        }
    )
    db.add(audit)
    db.commit()
    
    return report

@router.delete("/{id}")
def delete_threat_report(
    id: int,
    current_user: User = Depends(admin_required),
    db: Session = Depends(get_db)
):
    """Soft delete a threat report by setting status to archived (Admin only)."""
    report = db.query(ThreatReport).filter(ThreatReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    report.status = "archived"
    db.commit()
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="soft_delete_report",
        entity_type="threat_report",
        entity_id=id
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Threat report successfully archived (soft deleted)"}

@router.post("/{id}/vote")
def vote_threat(
    id: int,
    vote_in: VoteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upvote or downvote a threat report."""
    report = db.query(ThreatReport).filter(ThreatReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    existing_vote = db.query(CommunityVote).filter(
        CommunityVote.report_id == id, CommunityVote.user_id == current_user.id
    ).first()
    
    if existing_vote:
        if existing_vote.vote_type == vote_in.vote_type:
            # Clicked again, toggle off (delete vote)
            db.delete(existing_vote)
            db.commit()
            return {"message": "Vote removed"}
        else:
            # Change vote type
            existing_vote.vote_type = vote_in.vote_type
            db.commit()
            return {"message": f"Vote updated to {vote_in.vote_type}"}
    else:
        # Create new vote
        new_vote = CommunityVote(
            user_id=current_user.id,
            report_id=id,
            vote_type=vote_in.vote_type
        )
        db.add(new_vote)
        db.commit()
        return {"message": f"Vote recorded as {vote_in.vote_type}"}

@router.post("/{id}/bookmark")
def bookmark_threat(
    id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Toggle bookmark state for a threat report."""
    existing_bookmark = db.query(Bookmark).filter(
        Bookmark.report_id == id, Bookmark.user_id == current_user.id
    ).first()
    
    if existing_bookmark:
        db.delete(existing_bookmark)
        db.commit()
        return {"bookmarked": False, "message": "Bookmark removed"}
    else:
        new_bookmark = Bookmark(
            user_id=current_user.id,
            report_id=id
        )
        db.add(new_bookmark)
        db.commit()
        return {"bookmarked": True, "message": "Bookmark added"}

@router.post("/{id}/comment", response_model=CommentResponse)
def add_comment(
    id: int,
    comment_in: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Submit a discussion comment to a threat report."""
    report = db.query(ThreatReport).filter(ThreatReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    new_comment = Comment(
        user_id=current_user.id,
        report_id=id,
        content=comment_in.content,
        parent_id=comment_in.parent_id
    )
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    
    # Notify reporter if comment is on their threat report
    if report.reporter_id != current_user.id:
        notif = Notification(
            user_id=report.reporter_id,
            title="New comment on your report",
            message=f"{current_user.username} commented on your threat report: '{comment_in.content[:40]}...'",
            type="comment",
            link=f"/threat/{id}"
        )
        db.add(notif)
        db.commit()
        
    # Return formatted comment response
    return CommentResponse(
        id=new_comment.id,
        user_id=new_comment.user_id,
        username=current_user.username,
        report_id=new_comment.report_id,
        content=new_comment.content,
        parent_id=new_comment.parent_id,
        created_at=new_comment.created_at,
        replies=[]
    )

@router.get("/{id}/comments", response_model=List[CommentResponse])
def get_comments(
    id: int,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    """Retrieve comments for a specific threat report."""
    # Fetch root comments (parent_id is None)
    comments = db.query(Comment).filter(
        Comment.report_id == id, Comment.parent_id == None
    ).order_by(Comment.created_at.asc()).offset(skip).limit(limit).all()
    
    result = []
    for c in comments:
        # Fetch replies recursively
        replies = db.query(Comment).filter(Comment.parent_id == c.id).order_by(Comment.created_at.asc()).all()
        reply_responses = [
            CommentResponse(
                id=r.id,
                user_id=r.user_id,
                username=db.query(User.username).filter(User.id == r.user_id).scalar() or "Unknown",
                report_id=r.report_id,
                content=r.content,
                parent_id=r.parent_id,
                created_at=r.created_at,
                replies=[]
            )
            for r in replies
        ]
        
        result.append(
            CommentResponse(
                id=c.id,
                user_id=c.user_id,
                username=db.query(User.username).filter(User.id == c.user_id).scalar() or "Unknown",
                report_id=c.report_id,
                content=c.content,
                parent_id=c.parent_id,
                created_at=c.created_at,
                replies=reply_responses
            )
        )
        
    return result

@router.post("/{id}/false-positive")
def flag_false_positive(
    id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Flag a threat report as a false positive. Decreases confidence score slightly and flags system review."""
    report = db.query(ThreatReport).filter(ThreatReport.id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Threat report not found")
        
    # Mark as suspicious or under review, lower the score
    report.status = "suspicious"
    report.confidence_score = max(0.0, report.confidence_score - 10.0)
    db.commit()
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="flag_false_positive",
        entity_type="threat_report",
        entity_id=id
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Threat reported as false positive. Administrators will review.", "new_confidence_score": report.confidence_score}
