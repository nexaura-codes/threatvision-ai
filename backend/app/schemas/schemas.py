from pydantic import BaseModel, EmailStr, Field, HttpUrl
from typing import List, Optional, Any, Dict
from datetime import datetime

# ==========================================
# AUTH SCHEMAS
# ==========================================

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)
    role: Optional[str] = "community_member"  # community_member, researcher

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: EmailStr
    role: str
    reputation_score: int
    is_verified: bool
    is_active: bool
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None
    exp: Optional[int] = None

class PasswordResetRequest(BaseModel):
    email: EmailStr

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8)

# ==========================================
# THREAT SCHEMAS
# ==========================================

class ThreatReportCreate(BaseModel):
    indicator_value: str = Field(..., min_length=1, max_length=1000)
    indicator_type: str  # url, domain, ip, file_hash, email, apk, qr
    description: str = Field(..., min_length=10)
    category: str  # Phishing, Malware, Ransomware, etc.
    severity: Optional[str] = "info"

class ThreatEvidenceResponse(BaseModel):
    id: int
    report_id: int
    file_url: str
    file_type: str
    metadata_json: Optional[Dict[str, Any]] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True

class ApiVerificationResponse(BaseModel):
    id: int
    report_id: int
    api_name: str
    raw_response_json: Dict[str, Any]
    malicious_count: int
    total_engines: int
    score: float
    checked_at: datetime

    class Config:
        from_attributes = True

class AiPredictionResponse(BaseModel):
    id: int
    report_id: int
    model_name: str
    prediction_label: str
    confidence: float
    features_json: Optional[Dict[str, Any]] = None
    computed_at: datetime

    class Config:
        from_attributes = True

class ThreatScoreResponse(BaseModel):
    id: int
    report_id: int
    virustotal_score: float
    google_sb_score: float
    urlhaus_score: float
    abuseipdb_score: float
    phishtank_score: float
    otx_score: float
    talos_score: float
    ai_score: float
    final_score: float
    calculated_at: datetime

    class Config:
        from_attributes = True

class ThreatReportResponse(BaseModel):
    id: int
    reporter_id: int
    indicator_value: str
    indicator_type: str
    description: str
    category: str
    severity: str
    status: str
    confidence_score: float
    view_count: int
    created_at: datetime
    updated_at: datetime
    reporter: Optional[UserResponse] = None
    evidence: List[ThreatEvidenceResponse] = []
    api_verifications: List[ApiVerificationResponse] = []
    ai_predictions: List[AiPredictionResponse] = []
    scores: Optional[ThreatScoreResponse] = None
    upvote_count: int = 0
    downvote_count: int = 0
    user_vote: Optional[str] = None # "upvote", "downvote", or None
    is_bookmarked: bool = False

    class Config:
        from_attributes = True

class ThreatReportBriefResponse(BaseModel):
    id: int
    reporter_username: str
    indicator_value: str
    indicator_type: str
    category: str
    severity: str
    status: str
    confidence_score: float
    upvote_count: int
    downvote_count: int
    created_at: datetime

    class Config:
        from_attributes = True

class VoteRequest(BaseModel):
    vote_type: str # "upvote" or "downvote"

# ==========================================
# COMMUNITY SCHEMAS
# ==========================================

class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)
    parent_id: Optional[int] = None

class CommentResponse(BaseModel):
    id: int
    user_id: int
    username: str
    report_id: int
    content: str
    parent_id: Optional[int] = None
    created_at: datetime
    replies: List['CommentResponse'] = []

    class Config:
        from_attributes = True

# ==========================================
# ANALYTICS & ADMIN SCHEMAS
# ==========================================

class DashboardStatsResponse(BaseModel):
    total_threats: int
    verified_malicious: int
    suspicious: int
    community_members: int
    category_breakdown: Dict[str, int]
    severity_breakdown: Dict[str, int]
    type_breakdown: Dict[str, int]

class UserUpdateRole(BaseModel):
    role: str

class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int]
    username: Optional[str]
    action: str
    entity_type: str
    entity_id: Optional[int]
    old_value_json: Optional[Dict[str, Any]]
    new_value_json: Optional[Dict[str, Any]]
    ip_address: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True

# ==========================================
# NOTIFICATION SCHEMAS
# ==========================================

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    type: str
    is_read: bool
    link: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
