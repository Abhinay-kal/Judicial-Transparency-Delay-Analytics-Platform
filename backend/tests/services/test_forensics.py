import pytest
from unittest.mock import MagicMock
from app.services.forensics import detect_wealth_anomalies

def test_wealth_anomalies_detection():
    # Setup mock db
    mock_db = MagicMock()
    
    # Mocking rows returned by execute().fetchall()
    class MockRow:
        def __init__(self, year, assets, liabilities):
            self.declaration_year = year
            self.total_assets_inr = assets
            self.total_liabilities_inr = liabilities
            
    # Normal growth then massive spike
    mock_db.execute.return_value.fetchall.return_value = [
        MockRow(2020, 5_000_000, 0),
        MockRow(2021, 5_500_000, 0),
        MockRow(2022, 50_000_000, 0), # Massive spike
    ]
    
    # Run service
    result = detect_wealth_anomalies(mock_db, entity_node_id=1)
    
    assert result["anomaly_detected"] is True
    assert len(result["growth_timeline"]) == 2
    
    # First year growth
    assert result["growth_timeline"][0]["is_anomaly"] is False
    assert result["growth_timeline"][0]["absolute_growth_inr"] == 500_000
    
    # Second year growth (Anomaly)
    assert result["growth_timeline"][1]["is_anomaly"] is True
    assert result["growth_timeline"][1]["absolute_growth_inr"] == 44_500_000
    assert result["growth_timeline"][1]["growth_percentage"] > 300.0
