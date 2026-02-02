from pydantic import BaseModel
from typing import Optional, List
from enum import Enum
from datetime import datetime
from .models import UserRole, DocCategory, RequestStatus, ActionType

class UserBase(BaseModel):
    username: str
    email: str

class UserCreate(UserBase):
    password: str
    role: UserRole = UserRole.CITIZEN

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class User(UserBase):
    id: str
    role: UserRole
    is_mfa_enabled: bool
    mfa_secret: Optional[str] = None # Exposed for demonstration/testing ease
    # public_key: Optional[str] = None # Maybe don't return this always

    class Config:
        from_attributes = True

class IdentityDocumentCreate(BaseModel):
    category: DocCategory
    # File is uploaded as Form data, so this model is for metadata

class IdentityDocumentResponse(BaseModel):
    id: str
    owner_id: str
    category: DocCategory
    filename: str
    file_hash: str
    # Do not return sensitive fields like file_path or DEK directly

    class Config:
        from_attributes = True

class AccessRequestCreate(BaseModel):
    document_id: str
    verifier_id: str

class AccessRequestResponse(BaseModel):
    id: str
    document_id: str
    owner_id: str
    verifier_id: str
    verifier_username: Optional[str] = None
    document_category: Optional[str] = None
    status: RequestStatus
    requested_at: datetime

    class Config:
        from_attributes = True

class SharedDocumentResponse(BaseModel):
    document_id: str
    owner_username: str
    category: DocCategory
    filename: str
    request_id: str
    status: RequestStatus

    class Config:
        from_attributes = True