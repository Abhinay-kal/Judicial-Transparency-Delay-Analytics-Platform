"""Add support models

Revision ID: 67gffgfece8f
Revises: 56feeefdcd9f
Create Date: 2026-08-30 12:09:12.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '67gffgfece8f'
down_revision: Union[str, None] = '56feeefdcd9f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('support_campaigns',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('campaign_uid', sa.String(length=36), nullable=True),
    sa.Column('case_id', sa.Integer(), nullable=False),
    sa.Column('party_link_id', sa.Integer(), nullable=True),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('story', sa.Text(), nullable=False),
    sa.Column('target_amount_inr', sa.Float(), nullable=False),
    sa.Column('raised_amount_inr', sa.Float(), nullable=False),
    sa.Column('target_pro_bono_hours', sa.Integer(), nullable=False),
    sa.Column('pledged_pro_bono_hours', sa.Integer(), nullable=False),
    sa.Column('is_active', sa.Boolean(), nullable=False),
    sa.Column('is_anonymized', sa.Boolean(), nullable=False),
    sa.Column('managed_by_ngo', sa.String(length=255), nullable=True),
    sa.Column('metadata_json', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['case_id'], ['cases.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['party_link_id'], ['case_party_links.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('campaign_uid')
    )
    op.create_index('idx_campaign_case_party', 'support_campaigns', ['case_id', 'party_link_id'], unique=False)
    op.create_index('idx_campaign_status', 'support_campaigns', ['is_active'], unique=False)
    
    op.create_table('support_pledges',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('campaign_id', sa.Integer(), nullable=False),
    sa.Column('support_type', sa.String(length=50), nullable=False),
    sa.Column('amount_inr', sa.Float(), nullable=False),
    sa.Column('pro_bono_hours', sa.Integer(), nullable=False),
    sa.Column('donor_name', sa.String(length=255), nullable=False),
    sa.Column('donor_email', sa.String(length=255), nullable=False),
    sa.Column('donor_phone', sa.String(length=50), nullable=True),
    sa.Column('message', sa.Text(), nullable=True),
    sa.Column('status', sa.String(length=50), nullable=False),
    sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['campaign_id'], ['support_campaigns.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_pledge_campaign_status', 'support_pledges', ['campaign_id', 'status'], unique=False)

def downgrade() -> None:
    op.drop_table('support_pledges')
    op.drop_table('support_campaigns')
