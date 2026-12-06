import pytest
from unittest.mock import MagicMock
from app.services.bounties import create_bounty, claim_bounty, submit_work, approve_submission
from app.models.bounties import BountyTask, BountyStatus, LawStudentProfile, TaskSubmission, SubmissionStatus

def test_bounty_lifecycle():
    mock_db = MagicMock()
    
    # 1. Mock DB entities
    student = LawStudentProfile(
        id=10,
        full_name="Rahul S.",
        is_verified=True,
        total_earned_inr=0.0,
        tasks_completed=0
    )
    
    task = BountyTask(
        id=5,
        case_id=1,
        title="Draft Bail Application",
        reward_amount_inr=1500.0,
        status=BountyStatus.OPEN
    )
    
    submission = TaskSubmission(
        id=99,
        task_id=5,
        student_id=10,
        status=SubmissionStatus.PENDING_REVIEW
    )
    
    # Configure mock returns for claim_bounty
    mock_db.query.return_value.filter.return_value.first.side_effect = [task, student]
    
    # 2. Student Claims
    claim_res = claim_bounty(mock_db, 5, 10)
    assert claim_res["status"] == BountyStatus.CLAIMED
    assert task.claimed_by_student_id == 10
    
    # Re-configure for submit_work
    mock_db.query.return_value.filter.return_value.first.side_effect = [task]
    
    # 3. Student Submits Work
    sub_res = submit_work(mock_db, 5, 10, "Here is the drafted bail app...")
    assert task.status == BountyStatus.IN_REVIEW
    
    # Re-configure for approve_submission
    mock_db.query.return_value.filter.return_value.first.side_effect = [submission, task, student]
    
    # 4. Admin Approves
    approve_res = approve_submission(mock_db, 99)
    assert approve_res["status"] == SubmissionStatus.APPROVED
    assert task.status == BountyStatus.COMPLETED
    assert student.total_earned_inr == 1500.0 # Funds released!
    assert student.tasks_completed == 1
    
    mock_db.commit.assert_called()

def test_unverified_student_cannot_claim():
    mock_db = MagicMock()
    
    task = BountyTask(id=5, status=BountyStatus.OPEN)
    unverified_student = LawStudentProfile(id=11, is_verified=False)
    
    mock_db.query.return_value.filter.return_value.first.side_effect = [task, unverified_student]
    
    with pytest.raises(ValueError, match="Only verified law students can claim bounties"):
        claim_bounty(mock_db, 5, 11)

def test_student_rating_rolling_average():
    mock_db = MagicMock()
    
    task = BountyTask(
        id=7,
        status=BountyStatus.COMPLETED,
        funded_by_donor_email="donor@example.com",
        claimed_by_student_id=20,
        donor_rating=None
    )
    
    student = LawStudentProfile(
        id=20,
        rating=5.0,
        total_ratings_count=1  # They have one 5-star rating so far
    )
    
    mock_db.query.return_value.filter.return_value.first.side_effect = [task, student]
    
    from app.services.bounties import rate_student_work
    
    # Donor leaves a 3.0 star review
    res = rate_student_work(mock_db, 7, "donor@example.com", 3.0, "Average work")
    
    # Math: ((5.0 * 1) + 3.0) / 2 = 8.0 / 2 = 4.0
    assert res["new_student_rating"] == 4.0
    assert res["total_ratings"] == 2
    
    assert task.donor_rating == 3.0
    assert task.donor_review_text == "Average work"
    mock_db.commit.assert_called_once()
