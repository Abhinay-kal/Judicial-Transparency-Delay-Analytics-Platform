"""
Analytics API routes for case statistics and analysis.
Provides endpoints for comprehensive case data analytics.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from fastapi_cache.decorator import cache

from app.db.session import get_db
from app.services.case_analysis import CaseAnalysisService

router = APIRouter(
    prefix="/analytics",
    tags=["analytics"]
)


@router.get("/cases/summary")
@cache(expire=3600)
def get_case_summary(db: Session = Depends(get_db)):
    """Get comprehensive case statistics summary."""
    service = CaseAnalysisService(db)
    return service.get_case_statistics_summary()


@router.get("/cases/by-court")
@cache(expire=3600)
def get_cases_by_court(db: Session = Depends(get_db)):
    """Get case counts broken down by court."""
    service = CaseAnalysisService(db)
    return service.get_case_count_by_court()


@router.get("/cases/by-state")
@cache(expire=3600)
def get_cases_by_state(db: Session = Depends(get_db)):
    """Get case counts broken down by state."""
    service = CaseAnalysisService(db)
    return service.get_case_count_by_state()


@router.get("/cases/by-type")
@cache(expire=3600)
def get_cases_by_type(db: Session = Depends(get_db)):
    """Get case counts broken down by case type."""
    service = CaseAnalysisService(db)
    return service.get_case_count_by_type()


@router.get("/cases/disposal-status")
@cache(expire=3600)
def get_disposal_status(db: Session = Depends(get_db)):
    """Get distribution of cases by disposal status."""
    service = CaseAnalysisService(db)
    return {
        "disposal_distribution": service.get_disposal_status_distribution(),
        "pending_vs_disposed": service.get_pending_vs_disposed()
    }


@router.get("/cases/distribution/court-type")
@cache(expire=3600)
def get_court_type_distribution(db: Session = Depends(get_db)):
    """Get case distribution across courts and case types."""
    service = CaseAnalysisService(db)
    return service.get_case_distribution_court_type()


@router.get("/cases/distribution/state-type")
@cache(expire=3600)
def get_state_type_distribution(db: Session = Depends(get_db)):
    """Get case distribution across states and case types."""
    service = CaseAnalysisService(db)
    return service.get_case_distribution_state_type()


@router.get("/courts/performance")
@cache(expire=3600)
def get_court_performance(db: Session = Depends(get_db)):
    """Get performance overview for each court (disposal rates, pending cases, etc)."""
    service = CaseAnalysisService(db)
    return {
        "courts": service.get_court_performance_overview()
    }


@router.get("/cases/trend/12-months")
@cache(expire=3600)
def get_12month_trend(db: Session = Depends(get_db)):
    """Get 12-month trend of cases filed."""
    service = CaseAnalysisService(db)
    return service.get_cases_trend_12_months()


@router.get("/cases/by-date-range")
@cache(expire=3600)
def get_cases_by_date_range(
    start_date: str = Query(..., description="Start date (ISO format: YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (ISO format: YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """Get case counts for a specific date range."""
    service = CaseAnalysisService(db)
    return service.get_cases_filed_by_date_range(start_date, end_date)


@router.get("/cases/by-filing-month")
@cache(expire=3600)
def get_cases_by_filing_month(
    months_back: int = Query(12, ge=1, le=60, description="Number of months to look back"),
    db: Session = Depends(get_db)
):
    """Get case count by filing month for the last N months."""
    service = CaseAnalysisService(db)
    return service.get_cases_by_filing_month(months_back)


@router.get("/hearings/outcomes")
@cache(expire=3600)
def get_hearing_outcomes(db: Session = Depends(get_db)):
    """Get hearing outcomes distribution and adjournment rate."""
    service = CaseAnalysisService(db)
    return {
        "outcomes_distribution": service.get_hearing_outcomes_distribution(),
        "adjournment_rate": service.get_adjournment_rate()
    }


@router.get("/network")
@cache(expire=3600)
def get_network_graph(
    limit: int = Query(50, description="Max number of Advocate-Judge relationships to fetch"),
    db: Session = Depends(get_db)
):
    """Network graph data for Judge-Advocate relationships based on actual hearings."""
    service = CaseAnalysisService(db)
    return service.get_network_graph_data(limit=limit)


@router.get("/compare")
@cache(expire=3600)
def get_comparison(
    entity1_id: str, 
    entity1_type: str, 
    entity2_id: str, 
    entity2_type: str,
    db: Session = Depends(get_db)
):
    """Compare two entities (Judges or Advocates) side-by-side using real data."""
    service = CaseAnalysisService(db)
    
    def fetch_stats(entity_id, entity_type):
        if entity_type == "judge":
            return service.get_judge_stats(entity_id)
        elif entity_type == "advocate":
            return service.get_advocate_stats(entity_id)
        else:
            return {"error": "Unknown entity type"}
            
    return {
        "entity1": {
            "id": entity1_id,
            "type": entity1_type,
            "stats": fetch_stats(entity1_id, entity1_type)
        },
        "entity2": {
            "id": entity2_id,
            "type": entity2_type,
            "stats": fetch_stats(entity2_id, entity2_type)
        }
    }
