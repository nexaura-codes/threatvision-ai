import datetime
from sqlalchemy import (
    Column, Integer, String, Boolean, Float, DateTime, ForeignKey, 
    Text, JSON, UniqueConstraint, Enum
)
from sqlalchemy.orm import relationship
from app.database import Base

# Enums
INDICATOR_TYPES = ('url', 'domain', 'ip', 'file_hash', 'email', 'apk', 'qr')
THREAT_STATUSES = ('submitted', 'verifying', 'verified_malicious', 'suspicious', 'safe', 'false_positive', 'duplicate', 'archived')
THREAT_SEVERITIES = ('critical', 'high', 'medium', 'low', 'info')
USER_ROLES = ('guest', 'community_member', 'researcher', 'moderator', 'admin')

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(Enum(*USER_ROLES, name="user_role"), default="community_member", nullable=False)
    reputation_score = Column(Integer, default=100, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    avatar_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    reports = relationship("ThreatReport", back_populates="reporter")
    votes = relationship("CommunityVote", back_populates="user")
    comments = relationship("Comment", back_populates="user")
    bookmarks = relationship("Bookmark", back_populates="user")
    notifications = relationship("Notification", back_populates="user")
    audit_logs = relationship("AuditLog", back_populates="user")
    datasets = relationship("CrimeDataset", back_populates="uploader")
    search_history = relationship("SearchHistory", back_populates="user")

class ThreatReport(Base):
    __tablename__ = "threat_reports"
    
    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    indicator_value = Column(String(1000), index=True, nullable=False)
    indicator_type = Column(Enum(*INDICATOR_TYPES, name="indicator_type"), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(100), nullable=False)  # Phishing, Malware, Ransomware, etc.
    severity = Column(Enum(*THREAT_SEVERITIES, name="threat_severity"), default="info", nullable=False)
    status = Column(Enum(*THREAT_STATUSES, name="threat_status"), default="submitted", nullable=False)
    confidence_score = Column(Float, default=0.0, nullable=False)  # Final score 0-100
    view_count = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    reporter = relationship("User", back_populates="reports")
    evidence = relationship("ThreatEvidence", back_populates="report", cascade="all, delete-orphan")
    api_verifications = relationship("ApiVerification", back_populates="report", cascade="all, delete-orphan")
    ai_predictions = relationship("AiPrediction", back_populates="report", cascade="all, delete-orphan")
    scores = relationship("ThreatScore", uselist=False, back_populates="report", cascade="all, delete-orphan")
    votes = relationship("CommunityVote", back_populates="report", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="report", cascade="all, delete-orphan")
    bookmarks = relationship("Bookmark", back_populates="report", cascade="all, delete-orphan")

class ThreatEvidence(Base):
    __tablename__ = "threat_evidence"
    
    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("threat_reports.id"), nullable=False)
    file_url = Column(String(500), nullable=False)
    file_type = Column(String(100), nullable=False)  # image/png, application/pdf, etc.
    metadata_json = Column(JSON, nullable=True)      # size, dimension, original_name
    uploaded_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    report = relationship("ThreatReport", back_populates="evidence")

class ApiVerification(Base):
    __tablename__ = "api_verifications"
    
    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("threat_reports.id"), nullable=False)
    api_name = Column(String(100), nullable=False)    # virustotal, google_safe_browsing, etc.
    raw_response_json = Column(JSON, nullable=False)
    malicious_count = Column(Integer, default=0, nullable=False)
    total_engines = Column(Integer, default=0, nullable=False)
    score = Column(Float, default=0.0, nullable=False)
    checked_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    report = relationship("ThreatReport", back_populates="api_verifications")

class AiPrediction(Base):
    __tablename__ = "ai_predictions"
    
    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("threat_reports.id"), nullable=False)
    model_name = Column(String(100), nullable=False)     # url_rf_v1, nlp_lr_v1
    prediction_label = Column(String(100), nullable=False) # malicious, benign, scam, etc.
    confidence = Column(Float, default=0.0, nullable=False)
    features_json = Column(JSON, nullable=True)
    computed_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    report = relationship("ThreatReport", back_populates="ai_predictions")

class ThreatScore(Base):
    __tablename__ = "threat_scores"
    
    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("threat_reports.id"), nullable=False)
    virustotal_score = Column(Float, default=0.0, nullable=False)
    google_sb_score = Column(Float, default=0.0, nullable=False)
    urlhaus_score = Column(Float, default=0.0, nullable=False)
    abuseipdb_score = Column(Float, default=0.0, nullable=False)
    phishtank_score = Column(Float, default=0.0, nullable=False)
    otx_score = Column(Float, default=0.0, nullable=False)
    talos_score = Column(Float, default=0.0, nullable=False)
    ai_score = Column(Float, default=0.0, nullable=False)
    final_score = Column(Float, default=0.0, nullable=False)
    calculated_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    report = relationship("ThreatReport", back_populates="scores")

class CommunityVote(Base):
    __tablename__ = "community_votes"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    report_id = Column(Integer, ForeignKey("threat_reports.id"), nullable=False)
    vote_type = Column(String(10), nullable=False) # "upvote" or "downvote"
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    __table_args__ = (
        UniqueConstraint('user_id', 'report_id', name='uq_user_report_vote'),
    )
    
    # Relationships
    user = relationship("User", back_populates="votes")
    report = relationship("ThreatReport", back_populates="votes")

class Comment(Base):
    __tablename__ = "comments"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    report_id = Column(Integer, ForeignKey("threat_reports.id"), nullable=False)
    content = Column(Text, nullable=False)
    parent_id = Column(Integer, ForeignKey("comments.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    user = relationship("User", back_populates="comments")
    report = relationship("ThreatReport", back_populates="comments")
    replies = relationship("Comment", backref="parent", remote_side=[id])

class Bookmark(Base):
    __tablename__ = "bookmarks"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    report_id = Column(Integer, ForeignKey("threat_reports.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    __table_args__ = (
        UniqueConstraint('user_id', 'report_id', name='uq_user_report_bookmark'),
    )
    
    # Relationships
    user = relationship("User", back_populates="bookmarks")
    report = relationship("ThreatReport", back_populates="bookmarks")

class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(100), default="info", nullable=False) # info, threat_verified, alert
    is_read = Column(Boolean, default=False, nullable=False)
    link = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    user = relationship("User", back_populates="notifications")

class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True) # None for system events
    action = Column(String(255), nullable=False)
    entity_type = Column(String(100), nullable=False)
    entity_id = Column(Integer, nullable=True)
    old_value_json = Column(JSON, nullable=True)
    new_value_json = Column(JSON, nullable=True)
    ip_address = Column(String(100), nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    user = relationship("User", back_populates="audit_logs")

class CrimeDataset(Base):
    __tablename__ = "crime_datasets"
    
    id = Column(Integer, primary_key=True, index=True)
    uploader_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    file_url = Column(String(500), nullable=False)
    row_count = Column(Integer, nullable=False)
    analysis_json = Column(JSON, nullable=False)
    uploaded_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    uploader = relationship("User", back_populates="datasets")

class SearchHistory(Base):
    __tablename__ = "search_history"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    query = Column(String(255), nullable=False)
    result_count = Column(Integer, default=0, nullable=False)
    searched_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    # Relationships
    user = relationship("User", back_populates="search_history")

class ApiKey(Base):
    __tablename__ = "api_keys"
    
    id = Column(Integer, primary_key=True, index=True)
    service_name = Column(String(100), unique=True, index=True, nullable=False)
    encrypted_key = Column(String(1000), nullable=False)
    rate_limit_per_day = Column(Integer, default=1000, nullable=False)
    calls_today = Column(Integer, default=0, nullable=False)
    last_reset = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
