from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional

from app.db.session import get_db
from app.services.evidence import secure_evidence_payload, verify_evidence_integrity
from app.models.evidence import SubmitterRole

router = APIRouter()

@router.post("/secure-upload", response_model=Dict[str, Any])
async def secure_upload(
    case_id: int = Form(...),
    title: str = Form(...),
    submitter_role: SubmitterRole = Form(SubmitterRole.ANONYMOUS),
    description: Optional[str] = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Accepts an evidence file, cryptographically hashes it, pins to IPFS, and secures the record.
    """
    try:
        file_bytes = await file.read()
        result = secure_evidence_payload(
            db=db,
            case_id=case_id,
            title=title,
            file_bytes=file_bytes,
            mime_type=file.content_type or "application/octet-stream",
            submitter_role=submitter_role,
            description=description
        )
        return result
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/verify", response_model=Dict[str, Any])
async def verify_evidence(
    evidence_id: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Cryptographically verifies a provided file against the immutable evidence ledger.
    """
    try:
        file_bytes = await file.read()
        result = verify_evidence_integrity(db=db, evidence_id=evidence_id, file_bytes=file_bytes)
        return result
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
