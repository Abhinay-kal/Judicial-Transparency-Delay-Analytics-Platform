import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.entities import TimestampSoftDeleteMixin, Case


class BountyStatus(str, enum.Enum):
    OPEN = "OPEN"
    CLAIMED = "CLAIMED"
    IN_REVIEW = "IN_REVIEW"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class SubmissionStatus(str, enum.Enum):
    PENDING_REVIEW = "PENDING_REVIEW"
    REVISION_REQUESTED = "REVISION_REQUESTED"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


bounty_status_enum = Enum(
    BountyStatus,
    name="bounty_status_type",
    native_enum=False,
    validate_strings=True,
)

submission_status_enum = Enum(
    SubmissionStatus,
    name="submission_status_type",
    native_enum=False,
    validate_strings=True,
)


class LawStudentProfile(TimestampSoftDeleteMixin, Base):
    """Profile for law students participating in the gig engine."""
    __tablename__ = "law_student_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    student_uid: Mapped[str] = mapped_column(String(36), default=lambda: str(uuid.uuid4()), unique=True, index=True)
    
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    university: Mapped[str] = mapped_column(String(255), nullable=False)
    graduation_year: Mapped[int] = mapped_column(Integer, nullable=False)
    
    # Verification
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    student_id_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True) # Proof of enrollment
    
    # Stats
    total_earned_inr: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    tasks_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    rating: Mapped[float] = mapped_column(Float, default=5.0, nullable=False)
    total_ratings_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Web3 Integration
    wallet_address: Mapped[Optional[str]] = mapped_column(String(42), nullable=True)


class BountyTask(TimestampSoftDeleteMixin, Base):
    """A funded micro-task for a specific case."""
    __tablename__ = "bounty_tasks"
    __table_args__ = (
        Index("idx_bounty_case_status", "case_id", "status"),
        Index("idx_bounty_student", "claimed_by_student_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    task_uid: Mapped[str] = mapped_column(String(36), default=lambda: str(uuid.uuid4()), unique=True, index=True)
    
    case_id: Mapped[int] = mapped_column(ForeignKey("cases.id", ondelete="CASCADE"), nullable=False, index=True)
    
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    
    reward_amount_inr: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_hours: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    
    status: Mapped[BountyStatus] = mapped_column(bounty_status_enum, nullable=False, default=BountyStatus.OPEN)
    
    claimed_by_student_id: Mapped[Optional[int]] = mapped_column(ForeignKey("law_student_profiles.id", ondelete="SET NULL"), nullable=True)
    claimed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    
    # Web3 Integration
    escrow_tx_hash: Mapped[Optional[str]] = mapped_column(String(66), nullable=True)
    
    # Who funded this?
    funded_by_donor_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    
    # Ratings
    donor_rating: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    donor_review_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    rated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    
    case: Mapped[Case] = relationship("Case")
    student: Mapped[Optional[LawStudentProfile]] = relationship("LawStudentProfile")
    submissions: Mapped[list["TaskSubmission"]] = relationship("TaskSubmission", back_populates="task")


class TaskSubmission(TimestampSoftDeleteMixin, Base):
    """Work submitted by a student for a bounty."""
    __tablename__ = "bounty_task_submissions"
    __table_args__ = (
        Index("idx_submission_task_status", "task_id", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    task_id: Mapped[int] = mapped_column(ForeignKey("bounty_tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("law_student_profiles.id", ondelete="CASCADE"), nullable=False)
    
    submission_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    document_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    status: Mapped[SubmissionStatus] = mapped_column(submission_status_enum, nullable=False, default=SubmissionStatus.PENDING_REVIEW)
    
    reviewed_by_admin_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    review_feedback: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    task: Mapped[BountyTask] = relationship("BountyTask", back_populates="submissions")
    student: Mapped[LawStudentProfile] = relationship("LawStudentProfile")
