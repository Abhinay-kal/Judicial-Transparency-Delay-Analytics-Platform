import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.entities import TimestampSoftDeleteMixin, Case


class EvidenceStatus(str, enum.Enum):
    SECURED = "SECURED"
    VERIFIED = "VERIFIED"
    TAMPERED = "TAMPERED"
    WITHDRAWN = "WITHDRAWN"


class SubmitterRole(str, enum.Enum):
    VICTIM = "VICTIM"
    WHISTLEBLOWER = "WHISTLEBLOWER"
    LAWYER = "LAWYER"
    NGO = "NGO"
    JOURNALIST = "JOURNALIST"
    ANONYMOUS = "ANONYMOUS"


evidence_status_enum = Enum(
    EvidenceStatus,
    name="evidence_status_type",
    native_enum=False,
    validate_strings=True,
)

submitter_role_enum = Enum(
    SubmitterRole,
    name="submitter_role_type",
    native_enum=False,
    validate_strings=True,
)


class SecureEvidence(TimestampSoftDeleteMixin, Base):
    """Immutable evidence ledger entry for whistleblower/victim protection."""
    __tablename__ = "secure_evidence"
    __table_args__ = (
        Index("idx_evidence_case_status", "case_id", "status"),
        Index("idx_evidence_ipfs_cid", "ipfs_cid"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    evidence_uid: Mapped[str] = mapped_column(String(36), default=lambda: str(uuid.uuid4()), unique=True, index=True)
    
    case_id: Mapped[int] = mapped_column(ForeignKey("cases.id", ondelete="CASCADE"), nullable=False, index=True)
    
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Cryptography
    sha256_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    ipfs_cid: Mapped[Optional[str]] = mapped_column(String(255), nullable=True) # Web3 decentralized storage identifier
    file_mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    
    # Submitter info
    submitter_role: Mapped[SubmitterRole] = mapped_column(submitter_role_enum, nullable=False, default=SubmitterRole.ANONYMOUS)
    is_encrypted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    
    status: Mapped[EvidenceStatus] = mapped_column(evidence_status_enum, nullable=False, default=EvidenceStatus.SECURED)
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    
    metadata_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)

    # Relationships
    case: Mapped[Case] = relationship("Case")
