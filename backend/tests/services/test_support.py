import pytest
from unittest.mock import MagicMock
from app.services.support import create_pledge, get_campaign_details
from app.models.support import SupportCampaign, SupportType
from app.models.entities import Case, PublicStatus

def test_create_pledge_updates_totals():
    # Setup mock db
    mock_db = MagicMock()
    
    # Mock campaign
    campaign = SupportCampaign(
        id=1,
        title="Help fund legal fees",
        is_active=True,
        raised_amount_inr=0.0,
        pledged_pro_bono_hours=0
    )
    
    # Setup query return
    mock_db.query.return_value.filter.return_value.first.return_value = campaign
    
    pledge_data = {
        "support_type": SupportType.FINANCIAL,
        "amount_inr": 5000.0,
        "donor_email": "test@example.com"
    }
    
    result = create_pledge(mock_db, campaign.id, pledge_data)
    
    assert result["status"] == "ACCEPTED"
    assert campaign.raised_amount_inr == 5000.0
    mock_db.commit.assert_called_once()
    mock_db.add.assert_called_once()


def test_get_campaign_details_anonymizes_protected_cases():
    mock_db = MagicMock()
    
    campaign = SupportCampaign(
        id=1,
        case_id=10,
        title="Help survivor XYZ",
        story="Real story details here...",
        is_active=True,
        is_anonymized=False # But case will be HIDDEN
    )
    
    case = Case(
        id=10,
        public_status=PublicStatus.HIDDEN
    )
    
    # Mock first query (campaign) and second query (case)
    mock_db.query.return_value.filter.return_value.first.side_effect = [campaign, case]
    
    result = get_campaign_details(mock_db, 10)
    
    assert result is not None
    assert result["is_anonymized"] is True
    assert "REDACTED" in result["title"]
