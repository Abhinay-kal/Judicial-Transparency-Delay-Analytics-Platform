import enum
import uuid
from datetime import date, datetime
from typing import Optional

from sqlalchemy import Boolean, Date, DateTime, Enum, Float, ForeignKey, Index, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.entities import TimestampSoftDeleteMixin


class EntityNodeType(str, enum.Enum):
    JUDGE = "JUDGE"
    ADVOCATE = "ADVOCATE"
    POLITICIAN = "POLITICIAN"
    COMPANY = "COMPANY"
    SHELL_COMPANY = "SHELL_COMPANY"
    TRUST = "TRUST"
    INDIVIDUAL = "INDIVIDUAL"
    POLITICAL_PARTY = "POLITICAL_PARTY"
    UNKNOWN = "UNKNOWN"


class RelationshipType(str, enum.Enum):
    DIRECTOR_OF = "DIRECTOR_OF"
    SHAREHOLDER_IN = "SHAREHOLDER_IN"
    SPOUSE_OF = "SPOUSE_OF"
    RELATIVE_OF = "RELATIVE_OF"
    DONATED_TO = "DONATED_TO"
    RECEIVED_FUNDS_FROM = "RECEIVED_FUNDS_FROM"
    BENEFICIAL_OWNER_OF = "BENEFICIAL_OWNER_OF"
    PARTNER_IN = "PARTNER_IN"
    EMPLOYED_BY = "EMPLOYED_BY"
    OTHER = "OTHER"


class TransactionType(str, enum.Enum):
    ELECTORAL_BOND = "ELECTORAL_BOND"
    CASH_DEPOSIT = "CASH_DEPOSIT"
    REAL_ESTATE_PURCHASE = "REAL_ESTATE_PURCHASE"
    STOCK_TRANSFER = "STOCK_TRANSFER"
    UNKNOWN = "UNKNOWN"


entity_node_type_enum = Enum(
    EntityNodeType,
    name="entity_node_type",
    native_enum=False,
    validate_strings=True,
)


relationship_type_enum = Enum(
    RelationshipType,
    name="relationship_type",
    native_enum=False,
    validate_strings=True,
)


transaction_type_enum = Enum(
    TransactionType,
    name="transaction_type",
    native_enum=False,
    validate_strings=True,
)


class EntityNode(TimestampSoftDeleteMixin, Base):
    """A polymorphic node in the Knowledge Graph for financial forensics."""
    __tablename__ = "financial_entity_nodes"
    __table_args__ = (
        Index("idx_financial_entity_type_name", "node_type", "name"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    node_id: Mapped[str] = mapped_column(String(36), default=lambda: str(uuid.uuid4()), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    node_type: Mapped[EntityNodeType] = mapped_column(entity_node_type_enum, nullable=False, index=True)
    
    # Optional links to core judicial models
    linked_judge_id: Mapped[Optional[int]] = mapped_column(ForeignKey("judges.id"), nullable=True, index=True)
    linked_advocate_id: Mapped[Optional[int]] = mapped_column(ForeignKey("advocates.id"), nullable=True, index=True)

    # Identifiers
    pan_number: Mapped[Optional[str]] = mapped_column(String(20), nullable=True, index=True)
    cin_number: Mapped[Optional[str]] = mapped_column(String(50), nullable=True, index=True) # Corporate ID

    metadata_json: Mapped[dict] = mapped_column("metadata", JSONB, nullable=False, default=dict)

    # Note: relationships for Graph edges are defined via EntityRelationship


class EntityRelationship(TimestampSoftDeleteMixin, Base):
    """Directed edges for the Knowledge Graph."""
    __tablename__ = "financial_entity_relationships"
    __table_args__ = (
        UniqueConstraint("source_node_id", "target_node_id", "relationship_type", name="uq_financial_edge"),
        Index("idx_financial_edge_source", "source_node_id"),
        Index("idx_financial_edge_target", "target_node_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    source_node_id: Mapped[int] = mapped_column(ForeignKey("financial_entity_nodes.id", ondelete="CASCADE"), nullable=False)
    target_node_id: Mapped[int] = mapped_column(ForeignKey("financial_entity_nodes.id", ondelete="CASCADE"), nullable=False)
    relationship_type: Mapped[RelationshipType] = mapped_column(relationship_type_enum, nullable=False, index=True)
    
    # Financial/Edge specifics
    percent_ownership: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    start_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    end_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    metadata_json: Mapped[dict] = mapped_column("metadata", JSONB, nullable=False, default=dict)
    provenance_source: Mapped[Optional[str]] = mapped_column(String(255), nullable=True) # e.g. "MCA_API"

    source_node: Mapped[EntityNode] = relationship(
        "EntityNode", foreign_keys=[source_node_id]
    )
    target_node: Mapped[EntityNode] = relationship(
        "EntityNode", foreign_keys=[target_node_id]
    )


class AssetDisclosure(TimestampSoftDeleteMixin, Base):
    """Tracks public asset declarations (e.g. Supreme Court Judges' assets)."""
    __tablename__ = "financial_asset_disclosures"
    __table_args__ = (
        Index("idx_asset_disclosure_node_year", "entity_node_id", "declaration_year"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    entity_node_id: Mapped[int] = mapped_column(ForeignKey("financial_entity_nodes.id", ondelete="CASCADE"), nullable=False)
    declaration_year: Mapped[int] = mapped_column(Integer, nullable=False)
    
    total_assets_inr: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    total_liabilities_inr: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    
    # Granular break-down
    real_estate_value_inr: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    cash_and_bank_inr: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    jewelry_value_inr: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    vehicles_value_inr: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    raw_document_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadata_json: Mapped[dict] = mapped_column("metadata", JSONB, nullable=False, default=dict)


class FinancialTransaction(TimestampSoftDeleteMixin, Base):
    """High-value transfers, Electoral Bonds, or Bribes."""
    __tablename__ = "financial_transactions"
    __table_args__ = (
        Index("idx_financial_txn_date", "transaction_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    sender_node_id: Mapped[Optional[int]] = mapped_column(ForeignKey("financial_entity_nodes.id"), nullable=True)
    receiver_node_id: Mapped[Optional[int]] = mapped_column(ForeignKey("financial_entity_nodes.id"), nullable=True)
    
    transaction_type: Mapped[TransactionType] = mapped_column(transaction_type_enum, nullable=False, index=True)
    amount_inr: Mapped[float] = mapped_column(Float, nullable=False)
    transaction_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    
    # Specifics
    bond_number: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, index=True)
    remarks: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    provenance_source: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    sender: Mapped[Optional[EntityNode]] = relationship("EntityNode", foreign_keys=[sender_node_id])
    receiver: Mapped[Optional[EntityNode]] = relationship("EntityNode", foreign_keys=[receiver_node_id])
