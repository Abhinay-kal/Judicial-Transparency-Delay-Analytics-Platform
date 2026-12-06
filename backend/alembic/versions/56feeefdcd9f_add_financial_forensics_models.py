"""Add financial forensics models

Revision ID: 56feeefdcd9f
Revises: 4cb8086b690a
Create Date: 2026-08-30 11:56:39.996119

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '56feeefdcd9f'
down_revision: Union[str, None] = '4cb8086b690a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('financial_entity_nodes',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('node_id', sa.String(length=36), nullable=True),
    sa.Column('name', sa.String(length=255), nullable=False),
    sa.Column('node_type', sa.String(length=50), nullable=False),
    sa.Column('linked_judge_id', sa.Integer(), nullable=True),
    sa.Column('linked_advocate_id', sa.Integer(), nullable=True),
    sa.Column('pan_number', sa.String(length=20), nullable=True),
    sa.Column('cin_number', sa.String(length=50), nullable=True),
    sa.Column('metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['linked_advocate_id'], ['advocates.id'], ),
    sa.ForeignKeyConstraint(['linked_judge_id'], ['judges.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('node_id')
    )
    op.create_index('idx_financial_entity_type_name', 'financial_entity_nodes', ['node_type', 'name'], unique=False)
    
    op.create_table('financial_asset_disclosures',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('entity_node_id', sa.Integer(), nullable=False),
    sa.Column('declaration_year', sa.Integer(), nullable=False),
    sa.Column('total_assets_inr', sa.Float(), nullable=False),
    sa.Column('total_liabilities_inr', sa.Float(), nullable=False),
    sa.Column('real_estate_value_inr', sa.Float(), nullable=True),
    sa.Column('cash_and_bank_inr', sa.Float(), nullable=True),
    sa.Column('jewelry_value_inr', sa.Float(), nullable=True),
    sa.Column('vehicles_value_inr', sa.Float(), nullable=True),
    sa.Column('raw_document_url', sa.Text(), nullable=True),
    sa.Column('metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['entity_node_id'], ['financial_entity_nodes.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_asset_disclosure_node_year', 'financial_asset_disclosures', ['entity_node_id', 'declaration_year'], unique=False)
    
    op.create_table('financial_entity_relationships',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('source_node_id', sa.Integer(), nullable=False),
    sa.Column('target_node_id', sa.Integer(), nullable=False),
    sa.Column('relationship_type', sa.String(length=50), nullable=False),
    sa.Column('percent_ownership', sa.Float(), nullable=True),
    sa.Column('start_date', sa.Date(), nullable=True),
    sa.Column('end_date', sa.Date(), nullable=True),
    sa.Column('metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('provenance_source', sa.String(length=255), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['source_node_id'], ['financial_entity_nodes.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['target_node_id'], ['financial_entity_nodes.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('source_node_id', 'target_node_id', 'relationship_type', name='uq_financial_edge')
    )
    op.create_index('idx_financial_edge_source', 'financial_entity_relationships', ['source_node_id'], unique=False)
    op.create_index('idx_financial_edge_target', 'financial_entity_relationships', ['target_node_id'], unique=False)
    
    op.create_table('financial_transactions',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('sender_node_id', sa.Integer(), nullable=True),
    sa.Column('receiver_node_id', sa.Integer(), nullable=True),
    sa.Column('transaction_type', sa.String(length=50), nullable=False),
    sa.Column('amount_inr', sa.Float(), nullable=False),
    sa.Column('transaction_date', sa.Date(), nullable=True),
    sa.Column('bond_number', sa.String(length=255), nullable=True),
    sa.Column('remarks', sa.Text(), nullable=True),
    sa.Column('provenance_source', sa.String(length=255), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['receiver_node_id'], ['financial_entity_nodes.id'], ),
    sa.ForeignKeyConstraint(['sender_node_id'], ['financial_entity_nodes.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_financial_txn_date', 'financial_transactions', ['transaction_date'], unique=False)


def downgrade() -> None:
    op.drop_table('financial_transactions')
    op.drop_table('financial_entity_relationships')
    op.drop_table('financial_asset_disclosures')
    op.drop_table('financial_entity_nodes')
