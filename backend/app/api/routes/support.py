from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Dict, Any, Optional

from app.db.session import get_db
from app.services.support import create_pledge, get_campaign_details
from app.models.support import SupportType

router = APIRouter()

class PledgeCreateReq(BaseModel):
    support_type: SupportType
    amount_inr: float = 0.0
    pro_bono_hours: int = 0
    donor_name: str = "Anonymous"
    donor_email: str
    donor_phone: Optional[str] = None
    message: Optional[str] = None

@router.get("/campaign/{case_id}", response_model=Dict[str, Any])
def get_campaign(case_id: int, db: Session = Depends(get_db)):
    """
    Fetches the support campaign for a specific case.
    """
    try:
        campaign = get_campaign_details(db, case_id)
        if not campaign:
            raise HTTPException(status_code=404, detail="No active campaign found for this case")
        return campaign
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/campaign/{campaign_id}/pledge", response_model=Dict[str, Any])
def submit_pledge(campaign_id: int, req: PledgeCreateReq, db: Session = Depends(get_db)):
    """
    Submits a pledge intent (financial or legal) for a specific campaign.
    """
    try:
        result = create_pledge(db, campaign_id, req.dict())
        return result
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
