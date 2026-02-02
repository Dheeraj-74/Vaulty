from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas
from ..dependencies import get_db, get_current_user

router = APIRouter(tags=["Admin"])

@router.get("/admin/logs", dependencies=[Depends(get_current_user)])
def view_audit_logs(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    View all security audit logs.
    Restricted to ADMIN role only.
    Demonstrates 'Access Control' for a 3rd Subject (Admin).
    """
    if current_user.role != models.UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin privileges required")
    
    logs = db.query(models.AuditLog).all()
    return logs


@router.get("/admin/acl", dependencies=[Depends(get_current_user)])
def view_access_control_list(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    View all approved access grants (Access Control List).
    Shows which verifiers have access to which citizen documents.
    Restricted to ADMIN role only.
    """
    if current_user.role != models.UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin privileges required")
    
    # Get all approved access requests
    approved_requests = db.query(models.AccessRequest).filter(
        models.AccessRequest.status == models.RequestStatus.APPROVED
    ).all()
    
    # Enrich with readable names
    acl_entries = []
    for req in approved_requests:
        owner = db.query(models.User).filter(models.User.id == req.owner_id).first()
        verifier = db.query(models.User).filter(models.User.id == req.verifier_id).first()
        doc = db.query(models.IdentityDocument).filter(models.IdentityDocument.id == req.document_id).first()
        
        acl_entries.append({
            "id": req.id,
            "owner_username": owner.username if owner else "Unknown",
            "verifier_username": verifier.username if verifier else "Unknown",
            "document_category": doc.category.value if doc else "Unknown",
            "document_filename": doc.filename if doc else "Unknown",
            "granted_at": req.requested_at  # Using requested_at as grant time
        })
    
    return acl_entries


@router.get("/admin/access-matrix", dependencies=[Depends(get_current_user)])
def get_access_control_matrix(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Get the Access Control Matrix.
    Rows = Subjects (all users)
    Columns = Objects (all documents)
    Cells = Access rights (Owner/Read/Write/Audit)
    Restricted to ADMIN role only.
    """
    if current_user.role != models.UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin privileges required")
    
    # Get all users (subjects)
    users = db.query(models.User).all()
    subjects = []
    for user in users:
        subjects.append({
            "id": user.id,
            "username": user.username,
            "role": user.role.value
        })
    
    # Get all documents (objects)
    documents = db.query(models.IdentityDocument).all()
    objects = []
    doc_owners = {}  # Map doc_id -> owner_id
    for doc in documents:
        owner = db.query(models.User).filter(models.User.id == doc.owner_id).first()
        owner_name = owner.username if owner else "Unknown"
        objects.append({
            "id": doc.id,
            "label": f"{owner_name} ({doc.category.value.replace('_', ' ')})",
            "owner_id": doc.owner_id,
            "category": doc.category.value,
            "filename": doc.filename
        })
        doc_owners[doc.id] = doc.owner_id
    
    # Get all approved access grants
    approved_requests = db.query(models.AccessRequest).filter(
        models.AccessRequest.status == models.RequestStatus.APPROVED
    ).all()
    granted_access = {}  # (user_id, doc_id) -> True
    for req in approved_requests:
        granted_access[(req.verifier_id, req.document_id)] = True
    
    # Build the matrix
    # matrix[subject_id][object_id] = [list of rights]
    matrix = {}
    for user in users:
        matrix[user.id] = {}
        for doc in documents:
            rights = []
            
            # Owner has full access
            if doc.owner_id == user.id:
                rights = ["Owner", "Read", "Write"]
            # Verifier with approved access has Read
            elif (user.id, doc.id) in granted_access:
                rights = ["Read"]
            # Admin can view metadata (system-level)
            elif user.role == models.UserRole.ADMIN:
                rights = ["Audit"]
            # No access
            else:
                rights = []
            
            matrix[user.id][doc.id] = rights
    
    return {
        "subjects": subjects,
        "objects": objects,
        "matrix": matrix
    }
