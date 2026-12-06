from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional

from app.db.session import get_db
from app.services.bounties import create_bounty, claim_bounty, submit_work, approve_submission

router = APIRouter()

class BountyCreateReq(BaseModel):
    case_id: int
    title: str
    description: str
    reward_amount_inr: float
    donor_email: str

class SubmitWorkReq(BaseModel):
    submission_text: str
    document_url: Optional[str] = None

@router.post("/create", response_model=Dict[str, Any])
def api_create_bounty(req: BountyCreateReq, db: Session = Depends(get_db)):
    """Donor funds a new task."""
    try:
        return create_bounty(db, req.case_id, req.title, req.description, req.reward_amount_inr, req.donor_email)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{task_id}/claim", response_model=Dict[str, Any])
def api_claim_bounty(task_id: int, student_id: int, db: Session = Depends(get_db)):
    """Law student claims a task."""
    try:
        return claim_bounty(db, task_id, student_id)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{task_id}/submit", response_model=Dict[str, Any])
def api_submit_work(task_id: int, student_id: int, req: SubmitWorkReq, db: Session = Depends(get_db)):
    """Law student submits work for a claimed task."""
    try:
        return submit_work(db, task_id, student_id, req.submission_text, req.document_url)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/submissions/{submission_id}/approve", response_model=Dict[str, Any])
def api_approve_submission(submission_id: int, admin_id: int = 1, db: Session = Depends(get_db)):
    """Admin approves the submission and releases funds."""
    try:
        return approve_submission(db, submission_id, admin_id)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class RateWorkReq(BaseModel):
    donor_email: str
    rating: float
    review_text: Optional[str] = None

@router.post("/{task_id}/rate", response_model=Dict[str, Any])
def api_rate_student_work(task_id: int, req: RateWorkReq, db: Session = Depends(get_db)):
    """Donor rates the completed work of a student."""
    try:
        from app.services.bounties import rate_student_work
        return rate_student_work(db, task_id, req.donor_email, req.rating, req.review_text)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/open")
def api_get_open_bounties(db: Session = Depends(get_db)):
    """Fetch all open bounties."""
    from app.services.bounties import get_open_bounties
    return get_open_bounties(db)

@router.get("/student/{student_id}")
def api_get_student_bounties(student_id: int, db: Session = Depends(get_db)):
    """Fetch bounties claimed by a specific student."""
    from app.services.bounties import get_student_bounties
    return get_student_bounties(db, student_id)

@router.get("/student/{student_id}/profile")
def api_get_student_profile(student_id: int, db: Session = Depends(get_db)):
    """Fetch the profile of a specific law student."""
    from app.models.bounties import LawStudentProfile
    student = db.query(LawStudentProfile).filter(LawStudentProfile.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return {
        "id": student.id,
        "name": student.name,
        "university": student.university,
        "graduation_year": student.graduation_year,
        "bar_enrollment_number": student.bar_enrollment_number,
        "rating": student.rating,
        "total_ratings_count": student.total_ratings_count,
        "wallet_address": student.wallet_address
    }
