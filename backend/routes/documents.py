from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Response
from typing import List
from sqlalchemy.orm import Session
from .. import models, schemas, security_utils
from ..dependencies import get_db, get_current_user
import uuid
import os
import base64

router = APIRouter(tags=["Documents"])

UPLOAD_DIR = "uploads"
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

@router.post("/documents/upload", response_model=schemas.IdentityDocumentResponse)
def upload_document(
    file: UploadFile = File(...),
    category: models.DocCategory = Form(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Authorization Check
    if current_user.role != models.UserRole.CITIZEN:
         raise HTTPException(status_code=403, detail="Only Citizens can upload documents")

    content = file.file.read()
    
    # 1. Hashing (Req 4)
    file_hash = security_utils.calculate_hash(content)
    
    # 2. Digital Signature (Req 4)
    # Using stored private key (Demo: Decrypting assuming it was encrypted or using raw if raw)
    # In this demo, we stored it raw. In prod, decrypt with user session/password.
    signature = security_utils.sign_data(file_hash.encode(), current_user.encrypted_private_key)
    
    # 3. Encryption (Req 3)
    dek = security_utils.generate_aes_key()
    nonce, ciphertext, tag = security_utils.encrypt_aes(content, dek)
    
    encrypted_blob = nonce + tag + ciphertext
    filename = f"{uuid.uuid4()}.enc"
    file_path = os.path.join(UPLOAD_DIR, filename)
    with open(file_path, "wb") as f:
        f.write(encrypted_blob)
        
    # Encrypt DEK with Owner's Public Key
    encrypted_dek = security_utils.encrypt_rsa(dek, current_user.public_key)
    
    doc = models.IdentityDocument(
        owner_id=current_user.id,
        category=category,
        filename=file.filename,
        file_path=file_path,
        encrypted_dek=base64.b64encode(encrypted_dek).decode(),
        encryption_algo="AES-256-GCM",
        file_hash=file_hash,
        digital_signature=signature
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc

@router.get("/documents/shared-with-me", response_model=List[schemas.SharedDocumentResponse])
def list_shared_documents(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """
    List all documents that have been APPROVED for the current Verifier.
    """
    if current_user.role != models.UserRole.VERIFIER:
         raise HTTPException(status_code=403, detail="Only Verifiers can see shared documents")

    # Find all approved requests for this verifier
    requests = db.query(models.AccessRequest).filter(
        models.AccessRequest.verifier_id == current_user.id,
        models.AccessRequest.status == models.RequestStatus.APPROVED
    ).all()
    
    results = []
    for req in requests:
        doc = req.document
        owner = db.query(models.User).filter(models.User.id == doc.owner_id).first()
        results.append({
            "document_id": doc.id,
            "owner_username": owner.username if owner else "Unknown",
            "category": doc.category,
            "filename": doc.filename,
            "request_id": req.id,
            "status": req.status
        })
    return results

class DocumentSearchRequest(schemas.BaseModel):
    username: str
    category: models.DocCategory

@router.post("/documents/search", response_model=schemas.IdentityDocumentResponse)
def search_document(
    search_req: DocumentSearchRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Find a document ID by Owner's Username and Category.
    """
    if current_user.role != models.UserRole.VERIFIER:
         raise HTTPException(status_code=403, detail="Only Verifiers can search for documents")

    owner = db.query(models.User).filter(models.User.username == search_req.username).first()
    if not owner:
        raise HTTPException(status_code=404, detail="User not found")

    doc = db.query(models.IdentityDocument).filter(
        models.IdentityDocument.owner_id == owner.id,
        models.IdentityDocument.category == search_req.category
    ).first()
    
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found for this user/category")
        
    return doc

@router.post("/documents/request-access/{doc_id}")
def request_access(doc_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role != models.UserRole.VERIFIER:
        raise HTTPException(status_code=403, detail="Only Verifiers can request access")
        
    doc = db.query(models.IdentityDocument).filter(models.IdentityDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    req = models.AccessRequest(
        document_id=doc_id,
        owner_id=doc.owner_id,
        verifier_id=current_user.id,
        status=models.RequestStatus.PENDING
    )
    db.add(req)
    db.commit()

    # LOG ACCESS REQUEST
    log = models.AuditLog(
        user_id=current_user.id,
        username_snapshot=current_user.username,
        action=models.ActionType.ACCESS_REQUESTED,
        target_resource=f"DocID: {doc_id}",
        details=f"Verifier {current_user.username} requested access to {doc.filename}",
        ip_address="127.0.0.1"
    )
    db.add(log)
    db.commit()

    return {"message": "Access requested"}

@router.get("/documents/access-requests", response_model=list[schemas.AccessRequestResponse])
def list_access_requests(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """
    List all access requests received by the current user (Citizen).
    Returns verifier name and document category for display purposes.
    """
    requests = db.query(models.AccessRequest).filter(models.AccessRequest.owner_id == current_user.id).all()
    
    # Enrich with verifier username and document category
    result = []
    for req in requests:
        verifier = db.query(models.User).filter(models.User.id == req.verifier_id).first()
        doc = db.query(models.IdentityDocument).filter(models.IdentityDocument.id == req.document_id).first()
        result.append({
            "id": req.id,
            "document_id": req.document_id,
            "owner_id": req.owner_id,
            "verifier_id": req.verifier_id,
            "verifier_username": verifier.username if verifier else "Unknown",
            "document_category": doc.category.value if doc else "Unknown",
            "status": req.status,
            "requested_at": req.requested_at
        })
    return result

@router.post("/documents/approve-request/{req_id}")
def approve_request(req_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    req = db.query(models.AccessRequest).filter(models.AccessRequest.id == req_id).first()
    if not req or req.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    verifier = db.query(models.User).filter(models.User.id == req.verifier_id).first()
    doc = req.document
    
    # Key Exchange (Req 3): Decrypt DEK with Owner PrivKey, Encrypt with Verifier PubKey
    encrypted_dek_bytes = base64.b64decode(doc.encrypted_dek)
    dek = security_utils.decrypt_rsa(encrypted_dek_bytes, current_user.encrypted_private_key)
    
    shared_key = security_utils.encrypt_rsa(dek, verifier.public_key)
    
    req.encrypted_shared_key = base64.b64encode(shared_key).decode()
    req.status = models.RequestStatus.APPROVED
    
    # LOG DOC SHARE (Key Exchange)
    log = models.AuditLog(
        user_id=current_user.id,
        username_snapshot=current_user.username,
        action=models.ActionType.DOC_SHARE,
        target_resource=f"DocID: {doc.id}",
        details=f"Citizen {current_user.username} shared key with Verifier {verifier.username}",
        ip_address="127.0.0.1"
    )
    db.add(log)
    
    db.commit()
    return {"message": "Request approved and key shared securey"}

@router.get("/documents/my-documents", response_model=List[schemas.IdentityDocumentResponse])
def list_my_documents(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """
    List all documents uploaded by the current user (Citizen).
    """
    if current_user.role != models.UserRole.CITIZEN:
        # Strictly speaking only Citizens upload, but maybe Admin wants to see? 
        # For now restrict to Citizen or Owner logic
        pass 
    
    docs = db.query(models.IdentityDocument).filter(models.IdentityDocument.owner_id == current_user.id).all()
    return docs

@router.get("/documents/my-logs")
def list_my_logs(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """
    Fetch logs relevant to the current user.
    - Citizen: Logs about MY documents (e.g. who verified them).
    - Verifier: Logs about MY actions (e.g. documents I verified).
    """
    relevant_logs = []

    if current_user.role == models.UserRole.CITIZEN:
        # 1. Get my doc IDs
        my_docs = db.query(models.IdentityDocument.id).filter(models.IdentityDocument.owner_id == current_user.id).all()
        my_doc_ids = [d.id for d in my_docs]
        
        # 2. Find logs where details contains any of my doc IDs
        all_verify_logs = db.query(models.AuditLog).filter(models.AuditLog.action == models.ActionType.DOC_VERIFY).all()
        
        for log in all_verify_logs:
            for doc_id in my_doc_ids:
                if doc_id in log.details:
                    relevant_logs.append({
                        "timestamp": log.timestamp,
                        "verifier": log.username_snapshot,
                        "document_id": doc_id,
                        "action": "VERIFIED_SIGNATURE"
                    })
    
    elif current_user.role == models.UserRole.VERIFIER:
        # Find logs where I am the ACTOR (user_id) and action is DOC_VERIFY
        my_actions = db.query(models.AuditLog).filter(
            models.AuditLog.user_id == current_user.id,
            models.AuditLog.action == models.ActionType.DOC_VERIFY
        ).all()

        for log in my_actions:
            # Parse doc_id from details string "Signature Verified for Doc ID: {doc_id}"
            try:
                doc_id = log.details.split("Doc ID: ")[1]
                relevant_logs.append({
                    "timestamp": log.timestamp,
                    "document_id": doc_id,
                    "action": "VERIFIED_BY_ME"
                })
            except:
                pass

    return relevant_logs

@router.get("/documents/view/{doc_id}")
def view_document(doc_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    doc = db.query(models.IdentityDocument).filter(models.IdentityDocument.id == doc_id).first()
    
    dek = None
    
    if doc.owner_id == current_user.id:
        # Decrypt with Owner's Key
        dek = security_utils.decrypt_rsa(base64.b64decode(doc.encrypted_dek), current_user.encrypted_private_key)
    else:
        # Check for approved request
        req = db.query(models.AccessRequest).filter(
            models.AccessRequest.document_id == doc_id,
            models.AccessRequest.verifier_id == current_user.id,
            models.AccessRequest.status == models.RequestStatus.APPROVED
        ).first()
        if not req:
             raise HTTPException(status_code=403, detail="Access denied")
        dek = security_utils.decrypt_rsa(base64.b64decode(req.encrypted_shared_key), current_user.encrypted_private_key)
    
    # Decrypt File
    with open(doc.file_path, "rb") as f:
        data = f.read()
    
    nonce = data[:12]
    tag = data[12:28]
    ciphertext = data[28:]
    
    try:
        content = security_utils.decrypt_aes(ciphertext, dek, nonce, tag)
    except Exception:
        raise HTTPException(status_code=500, detail="Decryption failed (Integrity Error?)")

    # Integrity Check (Req 4)
    current_hash = security_utils.calculate_hash(content)
    if current_hash != doc.file_hash:
         raise HTTPException(status_code=500, detail=f"Integrity Check Failed! File corrupted. {current_hash} != {doc.file_hash}")

    # LOG DOC VIEW
    log = models.AuditLog(
        user_id=current_user.id,
        username_snapshot=current_user.username,
        action=models.ActionType.DOC_VIEW,
        target_resource=f"DocID: {doc_id}",
        details=f"User {current_user.username} decrypted/viewed {doc.filename}",
        ip_address="127.0.0.1"
    )
    db.add(log)
    db.commit()

    return Response(content=content, media_type="application/octet-stream")

@router.get("/documents/verify-signature/{doc_id}")
def verify_signature(doc_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    """
    Demonstrates Digital Signature Verification using Hash.
    Anyone can verify the validity of a document's signature if they have the ID.
    """
    doc = db.query(models.IdentityDocument).filter(models.IdentityDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    owner = doc.owner
    if not owner.public_key:
        raise HTTPException(status_code=400, detail="Owner has no public key")

    # 1. Hashing logic
    # In a real app, we might re-read the file to hash it again, or trust the stored hash if we just want to check signature vs hash.
    # To be thorough: Read file -> Decrypt (wait, we can't decrypt without keys).
    # Verification usually happens on the *Original* data.
    # But here, we signed the *Hash*. So we verify: Does Signature(Hash) == Hash?
    
    is_valid = security_utils.verify_signature(
        doc.file_hash.encode(), # Data that was signed
        doc.digital_signature,  # The Signature
        owner.public_key        # The Public Key
    )
    
    # LOG THE VERIFICATION (Visual Feedback Req)
    if is_valid:
        new_log = models.AuditLog(
            user_id=current_user.id,
            username_snapshot=current_user.username,
            action=models.ActionType.DOC_VERIFY,
            target_resource=f"{doc.category} ({doc.filename})",
            details=f"Signature Verified for Doc ID: {doc_id}",
            ip_address="127.0.0.1"
        )
        db.add(new_log)
        db.commit()
    
    return {
        "document_id": doc_id,
        "is_signature_valid": is_valid,
        "owner_id": owner.id,
        "algorithm": "SHA-256 + RSA-2048",
        "verified_by": current_user.username
    }
