import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.entities import TimestampSoftDeleteMixin, Case, CasePartyLink


class SupportType(str, enum.Enum):
    FINANCIAL = "FINANCIAL"
    PRO_BONO_LEGAL = "PRO_BONO_LEGAL"
    ADVOCACY = "ADVOCACY"
    SHELTER = "SHELTER"
    OTHER = "OTHER"


class PledgeStatus(str, enum.Enum):
    PENDING_VERIFICATION = "PENDING_VERIFICATION"
    ACCEPTED = "ACCEPTED"
    FULFILLED = "FULFILLED"
    REJECTED = "REJECTED"
    WITHDRAWN = "WITHDRAWN"


support_type_enum = Enum(
    SupportType,
    name="support_type",
    native_enum=False,
    validate_strings=True,
)

pledge_status_enum = Enum(
    PledgeStatus,
    name="pledge_status",
    native_enum=False,
    validate_strings=True,
)


class SupportCampaign(TimestampSoftDeleteMixin, Base):
    """A campaign to support a specific victim/party in a case."""
    __tablename__ = "support_campaigns"
    __table_args__ = (
        Index("idx_campaign_case_party", "case_id", "party_link_id"),
        Index("idx_campaign_status", "is_active"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    campaign_uid: Mapped[str] = mapped_column(String(36), default=lambda: str(uuid.uuid4()), unique=True, index=True)
    
    case_id: Mapped[int] = mapped_column(ForeignKey("cases.id", ondelete="CASCADE"), nullable=False, index=True)
    party_link_id: Mapped[Optional[int]] = mapped_column(ForeignKey("case_party_links.id", ondelete="SET NULL"), nullable=True)
    
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    story: Mapped[str] = mapped_column(Text, nullable=False)
    
    # Financial Goals
    target_amount_inr: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    raised_amount_inr: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    
    # Pro-bono Goals
    target_pro_bono_hours: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    pledged_pro_bono_hours: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_anonymized: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False) # For sensitive cases
    
    managed_by_ngo: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    
    metadata_json: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)

    # Relationships
    case: Mapped[Case] = relationship("Case")
    party: Mapped[Optional[CasePartyLink]] = relationship("CasePartyLink")
    pledges: Mapped[list["Pledge"]] = relationship("Pledge", back_populates="campaign")


class Pledge(TimestampSoftDeleteMixin, Base):
    """A commitment of support from a user or anonymous donor."""
    __tablename__ = "support_pledges"
    __table_args__ = (
        Index("idx_pledge_campaign_status", "campaign_id", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    campaign_id: Mapped[int] = mapped_column(ForeignKey("support_campaigns.id", ondelete="CASCADE"), nullable=False)
    
    support_type: Mapped[SupportType] = mapped_column(support_type_enum, nullable=False)
    
    amount_inr: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    pro_bono_hours: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    
    donor_name: Mapped[str] = mapped_column(String(255), nullable=False, default="Anonymous")
    donor_email: Mapped[str] = mapped_column(String(255), nullable=False)
    donor_phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    status: Mapped[PledgeStatus] = mapped_column(pledge_status_enum, nullable=False, default=PledgeStatus.PENDING_VERIFICATION)
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    
    campaign: Mapped[SupportCampaign] = relationship("SupportCampaign", back_populates="pledges")
