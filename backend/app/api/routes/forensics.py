from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any

from app.db.session import get_db
from app.services.forensics import find_conflicts_of_interest, detect_wealth_anomalies

router = APIRouter()

@router.get("/conflicts/{case_id}", response_model=Dict[str, Any])
def get_case_conflicts(case_id: int, max_depth: int = 3, db: Session = Depends(get_db)):
    """
    Scans the Knowledge Graph for conflicts of interest between the judge and parties/advocates
    in a given case. Uses recursive CTEs to traverse corporate layers.
    """
    try:
        conflicts = find_conflicts_of_interest(db, case_id=case_id, max_depth=max_depth)
        return conflicts
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/wealth-anomalies/{entity_node_id}", response_model=Dict[str, Any])
def get_wealth_anomalies(entity_node_id: int, db: Session = Depends(get_db)):
    """
    Analyzes asset disclosures over time to detect abnormal spikes in wealth.
    """
    try:
        anomalies = detect_wealth_anomalies(db, entity_node_id=entity_node_id)
        return anomalies
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
