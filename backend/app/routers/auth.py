from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.orm import Session
import datetime

from app.database import get_db
from app.models.models import User, AuditLog
from app.schemas.schemas import (
    UserRegister, UserLogin, UserResponse, Token, 
    PasswordResetRequest, PasswordResetConfirm
)
from app.utils.security import (
    get_password_hash, verify_password, 
    create_access_token, create_refresh_token, decode_token
)
from app.routers.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    """Register a new user, create records in database, and return JWT tokens."""
    # Check if user already exists
    existing_user = db.query(User).filter(
        (User.email == user_in.email) | (User.username == user_in.username)
    ).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered"
        )
    
    # Hash password and create user
    hashed_password = get_password_hash(user_in.password)
    
    # Determine role (default is community_member, unless moderator/admin which needs approval, 
    # but we can trust the client roles during hackathon setup for community/researcher)
    role = user_in.role if user_in.role in ["community_member", "researcher"] else "community_member"
    
    new_user = User(
        username=user_in.username,
        email=user_in.email,
        password_hash=hashed_password,
        role=role,
        reputation_score=100,
        is_verified=True,  # Auto verify for hackathon ease
        is_active=True
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Log audit event
    audit = AuditLog(
        user_id=new_user.id,
        action="register",
        entity_type="user",
        entity_id=new_user.id,
        new_value_json={"username": new_user.username, "role": new_user.role}
    )
    db.add(audit)
    db.commit()
    
    # Generate tokens
    access_token = create_access_token(subject=new_user.id, role=new_user.role)
    refresh_token = create_refresh_token(subject=new_user.id, role=new_user.role)
    
    return Token(access_token=access_token, refresh_token=refresh_token)

@router.post("/login", response_model=Token)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """Login with email and password and return access and refresh tokens."""
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User account is deactivated"
        )
    
    # Log audit event
    audit = AuditLog(
        user_id=user.id,
        action="login",
        entity_type="user",
        entity_id=user.id
    )
    db.add(audit)
    db.commit()
    
    # Generate tokens
    access_token = create_access_token(subject=user.id, role=user.role)
    refresh_token = create_refresh_token(subject=user.id, role=user.role)
    
    return Token(access_token=access_token, refresh_token=refresh_token)

@router.post("/refresh", response_model=Token)
def refresh_token(refresh_token_str: str = Body(..., embed=True), db: Session = Depends(get_db)):
    """Refresh access token using a valid refresh token."""
    payload = decode_token(refresh_token_str)
    if payload is None or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id_str = payload.get("sub")
    if not user_id_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token claims"
        )
    
    user_id = int(user_id_str)
    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User inactive or not found"
        )
        
    access_token = create_access_token(subject=user.id, role=user.role)
    new_refresh_token = create_refresh_token(subject=user.id, role=user.role)
    
    return Token(access_token=access_token, refresh_token=new_refresh_token)

@router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Logout endpoint. In JWT stateless system, client deletes the token. We log the audit trail."""
    audit = AuditLog(
        user_id=current_user.id,
        action="logout",
        entity_type="user",
        entity_id=current_user.id
    )
    db.add(audit)
    db.commit()
    return {"message": "Successfully logged out"}

@router.post("/forgot-password")
def forgot_password(request: PasswordResetRequest, db: Session = Depends(get_db)):
    """Forgot password request. In production, sends email. In hackathon, logs reset token."""
    user = db.query(User).filter(User.email == request.email).first()
    if not user:
        # Avoid user enumeration by returning success anyway
        return {"message": "If the email exists, a password reset link has been sent."}
    
    # Generate password reset token (using short-lived JWT)
    reset_token = create_access_token(subject=user.id, role=user.role, expires_delta=datetime.timedelta(minutes=15))
    
    # Mock send email by printing/logging
    print(f"PASSWORD RESET LINK: http://localhost:5173/reset-password?token={reset_token}")
    
    audit = AuditLog(
        user_id=user.id,
        action="forgot_password",
        entity_type="user",
        entity_id=user.id
    )
    db.add(audit)
    db.commit()
    
    return {"message": "If the email exists, a password reset link has been sent."}

@router.post("/reset-password")
def reset_password(request: PasswordResetConfirm, db: Session = Depends(get_db)):
    """Reset password using token from email."""
    payload = decode_token(request.token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
        
    user_id_str = payload.get("sub")
    if not user_id_str:
         raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid token claims"
        )
         
    user_id = int(user_id_str)
    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User not found or inactive"
        )
        
    user.password_hash = get_password_hash(request.new_password)
    db.commit()
    
    audit = AuditLog(
        user_id=user.id,
        action="reset_password",
        entity_type="user",
        entity_id=user.id
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Password has been reset successfully."}

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Get profile of current logged-in user."""
    return current_user
