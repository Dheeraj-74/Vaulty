import uuid
import enum
from sqlalchemy import Column, String, ForeignKey, DateTime, Enum, Table, Text, Boolean, LargeBinary
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base

# ---------------------------------------------------------
# ENUMS: Defined to satisfy "Access Control Model" & "Logging"
# ---------------------------------------------------------

class UserRole(str, enum.Enum):
    """
    Defines the Subjects for your Access Control Matrix.
    """
    ADMIN = "admin"              # System oversight
    CITIZEN = "citizen"          # Identity Owner (Uploads docs)
    VERIFIER = "verifier"        # Requesting Entity (e.g., Bank/Employer)

class DocCategory(str, enum.Enum):
    PASSPORT = "passport"
    DRIVERS_LICENSE = "drivers_license"
    PAN_CARD = "pan_card"
    VOTER_ID = "voter_id"

class RequestStatus(str, enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"

class ActionType(str, enum.Enum):
    """
    Granular actions for the Audit Log (Req 4).
    """
    LOGIN_SUCCESS = "LOGIN_SUCCESS"
    LOGIN_FAILED = "LOGIN_FAILED"        # Crucial for detecting brute force
    MFA_VERIFY = "MFA_VERIFY"            # Tracks 2FA usage
    
    DOC_UPLOAD = "DOC_UPLOAD"
    DOC_ENCRYPT = "DOC_ENCRYPT"
    DOC_SHARE = "DOC_SHARE"              # Key Exchange event
    DOC_VIEW = "DOC_VIEW"                # Decryption event
    DOC_VERIFY = "DOC_VERIFY"            # Signature Verification event
    ACCESS_REQUESTED = "ACCESS_REQUESTED" 
    
    INTEGRITY_FAIL = "INTEGRITY_FAIL"    # If hash doesn't match
    ACCESS_DENIED = "ACCESS_DENIED"      # Authorization failure

# ---------------------------------------------------------
# MODELS
# ---------------------------------------------------------

class User(Base):
    """
    Subject in the Access Control Matrix.
    Handles Authentication (SFA & MFA).
    """
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    
    
    # -- Authentication (Req 1) --
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True, nullable=True) # Added Email
    hashed_password = Column(String, nullable=False)  # SFA
    
    # -- MFA & NIST Compliance (Req 1) --
    mfa_secret = Column(String, nullable=True)        # TOTP Secret (Optional backup)
    is_mfa_enabled = Column(Boolean, default=True)    # Mandatory MFA
    
    # -- OTP Flow --
    otp_code = Column(String, nullable=True)
    otp_expires_at = Column(DateTime, nullable=True)
    
    # -- Access Control (Req 2) --
    role = Column(Enum(UserRole), default=UserRole.CITIZEN)
    
    # -- Key Exchange (Req 3) --
    # We store a Public Key for every user to facilitate secure Key Exchange 
    # (sharing docs without re-encrypting the whole file).
    public_key = Column(Text, nullable=True)
    encrypted_private_key = Column(Text, nullable=True) # Storing PEM of private key (ideally encrypted with master password)
    
    # Relationships
    documents = relationship("IdentityDocument", back_populates="owner")
    sent_requests = relationship("AccessRequest", foreign_keys="AccessRequest.verifier_id", back_populates="verifier")
    received_requests = relationship("AccessRequest", foreign_keys="AccessRequest.owner_id", back_populates="owner")
    logs = relationship("AuditLog", back_populates="user")


class IdentityDocument(Base):
    """
    Object in the Access Control Matrix.
    Handles Encryption, Hashing, and Signatures.
    """
    __tablename__ = "identity_documents"
    
    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    owner_id = Column(String, ForeignKey("users.id"))
    
    category = Column(Enum(DocCategory))
    filename = Column(String)
    
    # -- Encryption (Req 3) --
    file_path = Column(String, nullable=False)       # Path to the encrypted blob on disk
    encrypted_dek = Column(Text, nullable=False)     # Data Encryption Key (DEK) encrypted with Owner's Public Key
    encryption_algo = Column(String, default="AES-256-GCM") 
    
    # -- Hashing & Integrity (Req 4) --
    file_hash = Column(String, nullable=False)       # SHA-256 Hash of original file (for integrity check)
    digital_signature = Column(Text, nullable=True)  # Hash signed with Owner's Private Key (Non-repudiation)
    
    # -- Encoding (Req 5) --
    # Stores a Base64 string or QR code metadata for quick visual verification
    encoded_metadata = Column(Text, nullable=True)   

    owner = relationship("User", back_populates="documents")
    access_grants = relationship("AccessRequest", back_populates="document", cascade="all, delete-orphan")


class AccessRequest(Base):
    """
    Implements the Access Control List (ACL) (Req 2).
    Also handles the 'Key Exchange Mechanism' for sharing.
    """
    __tablename__ = "access_requests"
    
    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    
    document_id = Column(String, ForeignKey("identity_documents.id"))
    owner_id = Column(String, ForeignKey("users.id"))      # The Citizen
    verifier_id = Column(String, ForeignKey("users.id"))   # The Bank/Agency requesting access
    
    status = Column(Enum(RequestStatus), default=RequestStatus.PENDING)
    requested_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # -- Key Exchange (Req 3) --
    # If Approved, the owner encrypts the document's DEK using the Verifier's Public Key
    # and stores it here. The Verifier can then decrypt this to read the file.
    encrypted_shared_key = Column(Text, nullable=True)
    
    document = relationship("IdentityDocument", back_populates="access_grants")
    owner = relationship("User", foreign_keys=[owner_id], back_populates="received_requests")
    verifier = relationship("User", foreign_keys=[verifier_id], back_populates="sent_requests")


class AuditLog(Base):
    """
    Tracks all security events for the 'Evaluation Component'.
    """
    __tablename__ = "audit_logs"
    
    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    
    user_id = Column(String, ForeignKey("users.id"))
    username_snapshot = Column(String) # Captured in case user is deleted later
    
    action = Column(Enum(ActionType))
    target_resource = Column(String)   # E.g., "Passport_Final.pdf" or "User: admin"
    details = Column(String)           # E.g., "Failed Integrity Check - Hash Mismatch"
    
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    ip_address = Column(String, nullable=True) # NIST requires IP logging for auth events
    
    user = relationship("User", back_populates="logs")
