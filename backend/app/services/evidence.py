import hashlib
import uuid
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from datetime import datetime

from app.models.evidence import SecureEvidence, EvidenceStatus, SubmitterRole

def _compute_sha256(file_bytes: bytes) -> str:
    """Computes the SHA-256 hash of a file byte payload."""
    sha256_hash = hashlib.sha256()
    sha256_hash.update(file_bytes)
    return sha256_hash.hexdigest()

def _mock_ipfs_upload(file_bytes: bytes, file_hash: str) -> str:
    """Mocks pinning a file to IPFS and returns a dummy CID based on the hash."""
    # In production, we'd use pinata.pinFileToIPFS()
    return f"Qm{file_hash[:44]}" # Mock CID format

def secure_evidence_payload(
    db: Session, 
    case_id: int, 
    title: str, 
    file_bytes: bytes, 
    mime_type: str, 
    submitter_role: SubmitterRole = SubmitterRole.ANONYMOUS,
    description: Optional[str] = None
) -> Dict[str, Any]:
    """
    Hashes the payload, mocks IPFS upload, and secures the receipt in the database.
    """
    file_hash = _compute_sha256(file_bytes)
    
    # Check if this exact file was already uploaded to prevent duplicates
    existing = db.query(SecureEvidence).filter(SecureEvidence.sha256_hash == file_hash).first()
    if existing:
        raise ValueError("This exact file has already been secured as evidence.")
        
    ipfs_cid = _mock_ipfs_upload(file_bytes, file_hash)
    
    evidence = SecureEvidence(
        case_id=case_id,
        title=title,
        description=description,
        sha256_hash=file_hash,
        ipfs_cid=ipfs_cid,
        file_mime_type=mime_type,
        file_size_bytes=len(file_bytes),
        submitter_role=submitter_role,
        is_encrypted=True, # We assume files are encrypted before IPFS push
        status=EvidenceStatus.SECURED,
        verified_at=datetime.utcnow()
    )
    
    db.add(evidence)
    db.commit()
    db.refresh(evidence)
    
    return {
        "evidence_id": evidence.id,
        "evidence_uid": evidence.evidence_uid,
        "sha256_hash": evidence.sha256_hash,
        "ipfs_cid": evidence.ipfs_cid,
        "status": evidence.status
    }

def verify_evidence_integrity(db: Session, evidence_id: int, file_bytes: bytes) -> Dict[str, Any]:
    """
    Cryptographically verifies that the provided file matches the immutable record in the database.
    """
    evidence = db.query(SecureEvidence).filter(SecureEvidence.id == evidence_id).first()
    
    if not evidence:
        raise ValueError("Evidence record not found")
        
    computed_hash = _compute_sha256(file_bytes)
    
    is_valid = (computed_hash == evidence.sha256_hash)
    
    if not is_valid:
        # We flag it in the database
        evidence.status = EvidenceStatus.TAMPERED
        db.commit()
        
    return {
        "evidence_id": evidence.id,
        "is_valid": is_valid,
        "expected_hash": evidence.sha256_hash,
        "computed_hash": computed_hash,
        "status": evidence.status,
        "alert": "TAMPER DETECTED: The provided file has been altered." if not is_valid else "OK"
    }
