from fastapi import APIRouter, Depends, HTTPException, status, Response
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from .. import models, schemas, auth, security_utils
from ..dependencies import get_db, get_current_user
import pyotp
import qrcode
import io
import random
import datetime

router = APIRouter(tags=["Authentication"])

class LoginRequest(schemas.UserLogin):
    pass # Uses username, password from UserLogin

@router.post("/register", response_model=schemas.User)
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_password = auth.get_password_hash(user.password)
    priv, pub = security_utils.generate_key_pair()
    
    new_user = models.User(
        username=user.username,
        email=user.email,
        hashed_password=hashed_password,
        role=user.role,
        public_key=pub,
        encrypted_private_key=priv, 
        mfa_secret=pyotp.random_base32(),
        is_mfa_enabled=True # Mandatory MFA
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return new_user

@router.post("/auth/request-otp")
def request_login_otp(credentials: LoginRequest, db: Session = Depends(get_db)):
    """
    Step 1: Verify Password. If correct, generate and send (print) OTP.
    """
    user = db.query(models.User).filter(models.User.username == credentials.username).first()
    
    if not user or not auth.verify_password(credentials.password, user.hashed_password):
        # Log failure
        if user:
             db.add(models.AuditLog(
                user_id=user.id, username_snapshot=user.username,
                action=models.ActionType.LOGIN_FAILED, details="Invalid Password"
            ))
             db.commit()
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate OTP
    otp = str(random.randint(100000, 999999))
    user.otp_code = otp
    user.otp_expires_at = datetime.datetime.utcnow() + datetime.timedelta(minutes=5)
    db.commit()
    
    # "Send" OTP
    print(f"==========================================")
    print(f" [SMS GW] OTP for {user.username}: {otp}")
    print(f"==========================================")
    
    return {"message": "OTP sent to registered terminal/email. Please verify."}

@router.post("/token", response_model=schemas.Token)
def login_step2_verify(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """
    Step 2: Verify OTP.
    NOTE: The 'password' field in form_data should contain the OTP.
    """
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
        
    otp_input = form_data.password # Hijacking password field for OTP input
    
    # Verify OTP
    if not user.otp_code or user.otp_code != otp_input:
         db.add(models.AuditLog(
            user_id=user.id, username_snapshot=user.username,
            action=models.ActionType.LOGIN_FAILED, details="Invalid OTP"
        ))
         db.commit()
         raise HTTPException(status_code=401, detail="Invalid or Expired OTP")
         
    if user.otp_expires_at < datetime.datetime.utcnow():
         raise HTTPException(status_code=401, detail="OTP Expired")
    
    # Clear OTP
    user.otp_code = None
    
    # Log success
    db.add(models.AuditLog(
        user_id=user.id, username_snapshot=user.username,
        action=models.ActionType.LOGIN_SUCCESS, details="Login Successful (MFA)"
    ))
    db.commit()
    
    access_token = auth.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

# Keep these if needed, or remove if using only random OTP
@router.get("/mfa/qrcode")
def get_mfa_qrcode(current_user: models.User = Depends(get_current_user)):
    totp = pyotp.TOTP(current_user.mfa_secret)
    uri = totp.provisioning_uri(name=current_user.username, issuer_name="Vaulty")
    img = qrcode.make(uri)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return Response(content=buf.getvalue(), media_type="image/png")

@router.get("/users/me", response_model=schemas.User)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    """
    Fetch current user profile (for Frontend Context).
    """
    return current_user