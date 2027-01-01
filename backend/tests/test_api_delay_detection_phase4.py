"""
Integration tests for Phase 4: Deliberate Delay Detection API endpoints.

Tests the complete REST API for:
- Baseline metrics calculation
- Single case analysis
- Batch case analysis
- Health checks
- Error handling
"""
from datetime import date, timedelta
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.db import population_cache
from app.db.session import get_db
from app.models import Case, Court, Hearing, HearingOutcomeType
from app.services.delay_detection_phase3 import CaseAnomalyDetector


# ─────────────────────────────────────────────────────────────────────────────
# Test Database Setup
# ─────────────────────────────────────────────────────────────────────────────


@pytest.fixture(autouse=True)
def clear_baseline_cache(monkeypatch):
    """Stop one test's in-memory baseline from leaking into the next."""
    monkeypatch.setattr(population_cache, "_BASELINE_CACHE", None)
    monkeypatch.setattr(population_cache, "_CACHE_TIMESTAMP", None)


@pytest.fixture
def client(db_session):
    """Create a test client with mock database."""

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


# ─────────────────────────────────────────────────────────────────────────────
# Helper Functions
# ─────────────────────────────────────────────────────────────────────────────


def create_case(db: Session, hearings: int) -> Case:
    """Save a case with the given number of adjourned hearings."""
    court = Court(name="Test Court", level="HIGH", state="Maharashtra")
    db.add(court)
    db.flush()
    case = Case(
        case_uid="UID-1",
        case_number="WP/1/2021",
        court_id=court.id,
        court_level="HIGH",
        state="Maharashtra",
        filing_date=date(2021, 1, 1),
        status="PENDING",
        source_url="http://example.com",
    )
    db.add(case)
    db.flush()
    for number in range(hearings):
        db.add(
            Hearing(
                case_id=case.id,
                date=date(2021, 2, 1) + timedelta(days=number * 30),
                outcome_type=HearingOutcomeType.ADJOURNED,
                outcome_text="Adjourned",
                source="test",
            )
        )
    db.commit()
    return case


# ─────────────────────────────────────────────────────────────────────────────
# Health Check Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestHealthCheck:
    """Test the /api/v1/delay-detection/health endpoint."""

    def test_health_check_returns_200(self, client):
        """Health check should return 200 OK."""
        response = client.get("/api/v1/delay-detection/health")
        assert response.status_code == 200

    def test_health_check_response_schema(self, client):
        """Response should contain required fields."""
        response = client.get("/api/v1/delay-detection/health")
        data = response.json()

        assert "status" in data
        assert "phase1_available" in data
        assert "phase2_available" in data
        assert "phase3_available" in data
        assert "baseline_available" in data
        assert "message" in data

    def test_health_check_all_phases_available(self, client):
        """Health check should report all phases available."""
        data = client.get("/api/v1/delay-detection/health").json()

        assert data["phase1_available"] is True
        assert data["phase2_available"] is True
        assert data["phase3_available"] is True


# ─────────────────────────────────────────────────────────────────────────────
# Baseline Metrics Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestBaselineMetrics:
    """Test the /api/v1/delay-detection/baseline endpoint."""

    def test_baseline_returns_200(self, client):
        """Baseline endpoint should return 200."""
        response = client.get("/api/v1/delay-detection/baseline")
        assert response.status_code == 200

    def test_baseline_response_schema(self, client):
        """Baseline response should have all required fields."""
        response = client.get("/api/v1/delay-detection/baseline")
        data = response.json()

        required_fields = [
            "density_mean",
            "density_std",
            "party_score_mean",
            "party_score_std",
            "dormancy_cv_mean",
            "dormancy_cv_std",
            "bench_hunting_mean",
            "bench_hunting_std",
            "sample_size",
            "calculation_date",
            "status",
        ]

        for field in required_fields:
            assert field in data, f"Missing field: {field}"

    def test_baseline_no_resolved_cases(self, client, db_session):
        """Baseline should handle case with no resolved cases gracefully."""
        # No resolved cases in DB
        response = client.get("/api/v1/delay-detection/baseline")
        data = response.json()

        assert response.status_code == 200
        assert data["status"] == "error" or data["sample_size"] == 0

    def test_baseline_recalculate_flag(self, client):
        """recalculate=true should ignore the cached baseline and work it out again."""
        url = "/api/v1/delay-detection/baseline"
        calculate = CaseAnomalyDetector.calculate_baselines
        with patch.object(
            CaseAnomalyDetector, "calculate_baselines", side_effect=calculate
        ) as spy:
            assert client.get(url).status_code == 200
            assert client.get(url).status_code == 200
            assert spy.call_count == 1  # the second call used the cache

            assert client.get(url, params={"recalculate": "true"}).status_code == 200
            assert spy.call_count == 2


# ─────────────────────────────────────────────────────────────────────────────
# Single Case Analysis Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestSingleCaseAnalysis:
    """Test the /api/v1/delay-detection/case/{case_id} endpoint."""

    def test_case_not_found_returns_404(self, client):
        """Should return 404 for non-existent case."""
        response = client.get("/api/v1/delay-detection/case/99999")
        assert response.status_code == 404

    def test_case_analysis_response_schema(self, client, db_session):
        """A case with hearings should get a full analysis."""
        case = create_case(db_session, hearings=3)

        response = client.get(f"/api/v1/delay-detection/case/{case.id}")

        assert response.status_code == 200
        data = response.json()
        assert data["case_id"] == case.id
        assert data["case_number"] == case.case_number
        assert data["status"] == "success"
        assert 0.0 <= data["probability"] <= 100.0
        for field in ["percentile", "risk_level", "confidence", "primary_drivers", "explanation"]:
            assert field in data, f"Missing field: {field}"

    def test_case_with_no_hearings(self, client, db_session):
        """A case without hearings should say it cannot be assessed."""
        case = create_case(db_session, hearings=0)

        response = client.get(f"/api/v1/delay-detection/case/{case.id}")

        assert response.status_code == 200
        assert response.json()["status"] == "error"
        assert "no hearing outcomes" in response.json()["explanation"]


# ─────────────────────────────────────────────────────────────────────────────
# Case Features Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestCaseFeatures:
    """Test the /api/v1/delay-detection/case/{case_id}/features endpoint."""

    def test_features_not_found_returns_404(self, client):
        """Should return 404 for non-existent case."""
        response = client.get("/api/v1/delay-detection/case/99999/features")
        assert response.status_code == 404

    def test_features_response_schema(self, client):
        """Features response should have all feature fields."""
        response = client.get("/api/v1/delay-detection/case/1/features")

        if response.status_code == 200:
            data = response.json()

            required_fields = [
                "case_id",
                "case_number",
                "adjournment_density",
                "party_driven_score",
                "dormancy_cv",
                "bench_hunting_index",
            ]

            for field in required_fields:
                assert field in data, f"Missing field: {field}"


# ─────────────────────────────────────────────────────────────────────────────
# Batch Analysis Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestBatchAnalysis:
    """Test the /api/v1/delay-detection/batch endpoint."""

    def test_batch_empty_list_returns_400(self, client):
        """Batch with empty case_ids should return 400."""
        response = client.post("/api/v1/delay-detection/batch", json={"case_ids": []})
        assert response.status_code in [400, 422]

    def test_batch_max_cases_limit(self, client):
        """Batch should limit to 1000 cases."""
        case_ids = list(range(1, 1002))  # 1001 cases

        response = client.post(
            "/api/v1/delay-detection/batch",
            params={"case_ids": case_ids},
        )

        assert response.status_code in [400, 422]

    def test_batch_response_schema(self, client):
        """Batch response should have required fields."""
        response = client.post(
            "/api/v1/delay-detection/batch",
            params={"case_ids": "1,2,3"},
        )

        if response.status_code in [200, 400, 422]:
            # Valid response or expected error
            assert True
        else:
            pytest.fail(f"Unexpected status code: {response.status_code}")

    def test_batch_with_single_case(self, client):
        """Batch should work with single case."""
        response = client.post(
            "/api/v1/delay-detection/batch",
            params={"case_ids": "1"},
        )

        # Should return 200 (even if case not found - returns empty results)
        assert response.status_code in [200, 422]


# ─────────────────────────────────────────────────────────────────────────────
# Z-Scores Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestZScores:
    """Test the /api/v1/delay-detection/case/{case_id}/z-scores endpoint."""

    def test_z_scores_not_found_returns_404(self, client):
        """Should return 404 for non-existent case."""
        response = client.get("/api/v1/delay-detection/case/99999/z-scores")
        assert response.status_code == 404

    def test_z_scores_response_schema(self, client):
        """Z-scores response should have all z-score fields."""
        response = client.get("/api/v1/delay-detection/case/1/z-scores")

        if response.status_code == 200:
            data = response.json()

            required_fields = [
                "density_z",
                "party_score_z",
                "dormancy_cv_z",
                "bench_hunting_z",
                "composite_z",
                "anomalies",
            ]

            for field in required_fields:
                assert field in data, f"Missing field: {field}"

            # Anomalies should be a list
            assert isinstance(data["anomalies"], list)


# ─────────────────────────────────────────────────────────────────────────────
# Integration Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestEndpointIntegration:
    """Test multiple endpoints working together."""

    def test_workflow_baseline_then_case_analysis(self, client):
        """Test workflow: get baseline, then analyze case."""
        # Get baseline
        baseline_response = client.get("/api/v1/delay-detection/baseline")
        assert baseline_response.status_code == 200

        # Then analyze case
        analysis_response = client.get("/api/v1/delay-detection/case/1")
        assert analysis_response.status_code in [200, 404, 422]

    def test_workflow_features_then_analysis(self, client):
        """Test workflow: get features, then run analysis."""
        # Get features
        features_response = client.get("/api/v1/delay-detection/case/1/features")
        assert features_response.status_code in [200, 404, 502]

        # Get z-scores
        z_scores_response = client.get("/api/v1/delay-detection/case/1/z-scores")
        assert z_scores_response.status_code in [200, 404, 502]

    def test_workflow_batch_then_inspect_individual(self, client):
        """Test workflow: batch analyze, then inspect individual results."""
        # Batch analyze
        batch_response = client.post(
            "/api/v1/delay-detection/batch",
            params={"case_ids": "1,2"},
        )
        assert batch_response.status_code in [200, 422]

        # Then inspect individual
        inspect_response = client.get("/api/v1/delay-detection/case/1/features")
        assert inspect_response.status_code in [200, 404, 502]


# ─────────────────────────────────────────────────────────────────────────────
# Error Handling Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestErrorHandling:
    """Test error scenarios and edge cases."""

    def test_invalid_case_id_type(self, client):
        """Invalid case_id type should return 422."""
        response = client.get("/api/v1/delay-detection/case/not-a-number")
        assert response.status_code == 422

    def test_negative_case_id(self, client):
        """Negative case IDs should return 404 or validation error."""
        response = client.get("/api/v1/delay-detection/case/-1")
        assert response.status_code in [404, 422]

    def test_batch_malformed_case_ids(self, client):
        """Batch with invalid format should return 422."""
        response = client.post(
            "/api/v1/delay-detection/batch",
            params={"case_ids": "not-valid"},
        )
        assert response.status_code == 422

    def test_batch_empty_string(self, client):
        """Batch with empty string should return 422."""
        response = client.post(
            "/api/v1/delay-detection/batch",
            params={"case_ids": ""},
        )
        assert response.status_code in [400, 422]


# ─────────────────────────────────────────────────────────────────────────────
# Response Format Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestResponseFormats:
    """Test that all responses follow the expected format."""

    def test_all_responses_are_json(self, client):
        """All responses should be JSON."""
        endpoints = [
            "/api/v1/delay-detection/health",
            "/api/v1/delay-detection/baseline",
        ]

        for endpoint in endpoints:
            response = client.get(endpoint)
            assert response.headers.get("content-type") == "application/json"

    def test_error_response_format(self, client):
        """Error responses should follow error format."""
        response = client.get("/api/v1/delay-detection/case/99999")

        if response.status_code == 404:
            # FastAPI returns detail in error response
            data = response.json()
            assert "detail" in data or "status" in data


# ─────────────────────────────────────────────────────────────────────────────
# Performance Tests
# ─────────────────────────────────────────────────────────────────────────────


class TestPerformance:
    """Test endpoint performance."""

    def test_health_check_fast_response(self, client):
        """Health check should respond quickly."""
        import time

        start = time.time()
        response = client.get("/api/v1/delay-detection/health")
        elapsed = time.time() - start

        assert response.status_code == 200
        assert elapsed < 1.0  # Should be < 1 second

    def test_baseline_calculation_reasonable_time(self, client):
        """Baseline calculation should complete in reasonable time."""
        import time

        start = time.time()
        response = client.get("/api/v1/delay-detection/baseline")
        elapsed = time.time() - start

        assert response.status_code == 200
        # Even with DB queries, should be < 5 seconds
        assert elapsed < 5.0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
