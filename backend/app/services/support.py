from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.support import SupportCampaign, Pledge, PledgeStatus
from app.models.entities import Case, PublicStatus

def create_pledge(db: Session, campaign_id: int, pledge_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Creates a new pledge for a campaign and updates the campaign totals.
    """
    campaign = db.query(SupportCampaign).filter(SupportCampaign.id == campaign_id).first()
    if not campaign:
        raise ValueError("Campaign not found")
        
    if not campaign.is_active:
        raise ValueError("This campaign is no longer active")
        
    pledge = Pledge(
        campaign_id=campaign.id,
        support_type=pledge_data["support_type"],
        amount_inr=pledge_data.get("amount_inr", 0.0),
        pro_bono_hours=pledge_data.get("pro_bono_hours", 0),
        donor_name=pledge_data.get("donor_name", "Anonymous"),
        donor_email=pledge_data["donor_email"],
        donor_phone=pledge_data.get("donor_phone"),
        message=pledge_data.get("message"),
        status=PledgeStatus.ACCEPTED  # For MVP, auto-accept intent
    )
    
    db.add(pledge)
    
    # Update totals
    if pledge.amount_inr > 0:
        campaign.raised_amount_inr += pledge.amount_inr
    if pledge.pro_bono_hours > 0:
        campaign.pledged_pro_bono_hours += pledge.pro_bono_hours
        
    db.commit()
    db.refresh(pledge)
    
    return {
        "pledge_id": pledge.id,
        "status": pledge.status,
        "message": "Pledge successfully registered. The managing NGO will contact you."
    }

def get_campaign_details(db: Session, case_id: int) -> Optional[Dict[str, Any]]:
    """
    Fetches campaign details for a given case. 
    Applies strict data redaction if the campaign is marked as anonymized or the case is restricted.
    """
    campaign = db.query(SupportCampaign).filter(
        SupportCampaign.case_id == case_id,
        SupportCampaign.is_active == True,
        SupportCampaign.is_deleted == False
    ).first()
    
    if not campaign:
        return None
        
    case = db.query(Case).filter(Case.id == case_id).first()
    
    # Check if we need to anonymize
    needs_anonymization = campaign.is_anonymized or (case and case.public_status != PublicStatus.PUBLIC)
    
    result = {
        "campaign_id": campaign.id,
        "title": campaign.title,
        "story": campaign.story,
        "target_amount_inr": campaign.target_amount_inr,
        "raised_amount_inr": campaign.raised_amount_inr,
        "target_pro_bono_hours": campaign.target_pro_bono_hours,
        "pledged_pro_bono_hours": campaign.pledged_pro_bono_hours,
        "managed_by_ngo": campaign.managed_by_ngo,
        "is_anonymized": needs_anonymization
    }
    
    if needs_anonymization:
        # Redact specific identifying markers
        result["title"] = "[REDACTED: Protected Identity Case Support]"
        result["managed_by_ngo"] = campaign.managed_by_ngo if campaign.managed_by_ngo else "Verified NGO Partner"
        
    return result
