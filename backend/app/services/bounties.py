from typing import Dict, Any, List
from sqlalchemy.orm import Session
from datetime import datetime

from app.models.bounties import BountyTask, BountyStatus, LawStudentProfile, TaskSubmission, SubmissionStatus

def create_bounty(db: Session, case_id: int, title: str, description: str, reward_amount_inr: float, donor_email: str) -> Dict[str, Any]:
    task = BountyTask(
        case_id=case_id,
        title=title,
        description=description,
        reward_amount_inr=reward_amount_inr,
        funded_by_donor_email=donor_email,
        status=BountyStatus.OPEN
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return {"task_id": task.id, "status": task.status}

def claim_bounty(db: Session, task_id: int, student_id: int) -> Dict[str, Any]:
    task = db.query(BountyTask).filter(BountyTask.id == task_id).first()
    if not task:
        raise ValueError("Task not found")
        
    if task.status != BountyStatus.OPEN:
        raise ValueError(f"Task is not available (current status: {task.status.value})")
        
    student = db.query(LawStudentProfile).filter(LawStudentProfile.id == student_id).first()
    if not student:
        raise ValueError("Student profile not found")
        
    if not student.is_verified:
        raise ValueError("Only verified law students can claim bounties. Please upload your student ID.")
        
    task.claimed_by_student_id = student.id
    task.claimed_at = datetime.utcnow()
    task.status = BountyStatus.CLAIMED
    
    db.commit()
    
    return {"task_id": task.id, "status": task.status, "message": "Successfully claimed"}

def submit_work(db: Session, task_id: int, student_id: int, submission_text: str, document_url: str = None) -> Dict[str, Any]:
    task = db.query(BountyTask).filter(BountyTask.id == task_id).first()
    if not task or task.claimed_by_student_id != student_id:
        raise ValueError("Invalid task or you do not have permission to submit for this task.")
        
    submission = TaskSubmission(
        task_id=task.id,
        student_id=student_id,
        submission_text=submission_text,
        document_url=document_url,
        status=SubmissionStatus.PENDING_REVIEW
    )
    
    task.status = BountyStatus.IN_REVIEW
    
    db.add(submission)
    db.commit()
    db.refresh(submission)
    
    return {"submission_id": submission.id, "status": submission.status}

def approve_submission(db: Session, submission_id: int, admin_id: int = 1) -> Dict[str, Any]:
    submission = db.query(TaskSubmission).filter(TaskSubmission.id == submission_id).first()
    if not submission:
        raise ValueError("Submission not found")
        
    task = db.query(BountyTask).filter(BountyTask.id == submission.task_id).first()
    student = db.query(LawStudentProfile).filter(LawStudentProfile.id == submission.student_id).first()
    
    submission.status = SubmissionStatus.APPROVED
    submission.reviewed_by_admin_id = admin_id
    submission.reviewed_at = datetime.utcnow()
    
    task.status = BountyStatus.COMPLETED
    
    # Release funds
    student.total_earned_inr += task.reward_amount_inr
    student.tasks_completed += 1
    
    db.commit()
    
    return {
        "task_id": task.id,
        "submission_id": submission.id,
        "status": submission.status,
        "payout": task.reward_amount_inr,
        "student_total_earned": student.total_earned_inr
    }

def rate_student_work(db: Session, task_id: int, donor_email: str, rating: float, review_text: str = None) -> Dict[str, Any]:
    task = db.query(BountyTask).filter(BountyTask.id == task_id).first()
    if not task:
        raise ValueError("Task not found")
        
    if task.status != BountyStatus.COMPLETED:
        raise ValueError("You can only rate tasks that are marked COMPLETED.")
        
    if task.funded_by_donor_email != donor_email:
        raise ValueError("Only the original donor can review this task.")
        
    if task.donor_rating is not None:
        raise ValueError("This task has already been rated.")
        
    if rating < 1.0 or rating > 5.0:
        raise ValueError("Rating must be between 1.0 and 5.0")
        
    student = db.query(LawStudentProfile).filter(LawStudentProfile.id == task.claimed_by_student_id).first()
    if not student:
        raise ValueError("Assigned student not found")
        
    # Update task
    task.donor_rating = rating
    task.donor_review_text = review_text
    task.rated_at = datetime.utcnow()
    
    # Compute new rolling average for student profile
    current_avg = student.rating
    current_count = student.total_ratings_count
    
    new_avg = ((current_avg * current_count) + rating) / (current_count + 1)
    
    student.rating = round(new_avg, 2)
    student.total_ratings_count += 1
    
    db.commit()
    
    return {
        "task_id": task.id,
        "new_student_rating": student.rating,
        "total_ratings": student.total_ratings_count,
        "message": "Review submitted successfully"
    }

def get_open_bounties(db: Session) -> List[Dict[str, Any]]:
    tasks = db.query(BountyTask).filter(
        BountyTask.status == BountyStatus.OPEN,
        BountyTask.is_deleted == False
    ).order_by(BountyTask.created_at.desc()).all()
    
    return [
        {
            "id": t.id,
            "case_id": t.case_id,
            "title": t.title,
            "description": t.description,
            "reward_amount_inr": t.reward_amount_inr,
            "created_at": t.created_at.isoformat()
        } for t in tasks
    ]

def get_student_bounties(db: Session, student_id: int) -> List[Dict[str, Any]]:
    tasks = db.query(BountyTask).filter(
        BountyTask.claimed_by_student_id == student_id,
        BountyTask.is_deleted == False
    ).order_by(BountyTask.updated_at.desc()).all()
    
    return [
        {
            "id": t.id,
            "case_id": t.case_id,
            "title": t.title,
            "description": t.description,
            "reward_amount_inr": t.reward_amount_inr,
            "status": t.status.value,
            "claimed_at": t.claimed_at.isoformat() if t.claimed_at else None
        } for t in tasks
    ]
