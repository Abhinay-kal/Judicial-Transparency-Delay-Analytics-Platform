import pytest
from unittest.mock import MagicMock
from app.services.evidence import secure_evidence_payload, verify_evidence_integrity
from app.models.evidence import SecureEvidence, EvidenceStatus, SubmitterRole

def test_secure_evidence_hashing():
    mock_db = MagicMock()
    
    # Simulate DB having no duplicate
    mock_db.query.return_value.filter.return_value.first.return_value = None
    
    file_bytes = b"This is a highly sensitive witness affidavit."
    
    result = secure_evidence_payload(
        db=mock_db,
        case_id=1,
        title="Affidavit.pdf",
        file_bytes=file_bytes,
        mime_type="application/pdf",
        submitter_role=SubmitterRole.WHISTLEBLOWER
    )
    
    # Hashing check
    assert result["sha256_hash"] is not None
    assert len(result["sha256_hash"]) == 64
    assert result["ipfs_cid"].startswith("Qm")
    assert result["status"] == EvidenceStatus.SECURED
    
    mock_db.add.assert_called_once()
    mock_db.commit.assert_called_once()


def test_verify_evidence_integrity_tamper_detection():
    mock_db = MagicMock()
    
    original_bytes = b"This is a highly sensitive witness affidavit."
    # We pre-compute the expected hash for the mock DB record
    import hashlib
    expected_hash = hashlib.sha256(original_bytes).hexdigest()
    
    evidence = SecureEvidence(
        id=1,
        sha256_hash=expected_hash,
        status=EvidenceStatus.SECURED
    )
    
    mock_db.query.return_value.filter.return_value.first.return_value = evidence
    
    # Scenario 1: Unaltered file
    result_valid = verify_evidence_integrity(mock_db, 1, original_bytes)
    assert result_valid["is_valid"] is True
    assert result_valid["alert"] == "OK"
    assert evidence.status == EvidenceStatus.SECURED
    
    # Scenario 2: Tampered file (someone changes a single character)
    tampered_bytes = b"This is a highly sensitive witness affidavit!"
    result_tampered = verify_evidence_integrity(mock_db, 1, tampered_bytes)
    
    assert result_tampered["is_valid"] is False
    assert "TAMPER DETECTED" in result_tampered["alert"]
    assert evidence.status == EvidenceStatus.TAMPERED
    mock_db.commit.assert_called_once() # Ensures the DB flags the evidence as tampered
