"""Add case_entities

Revision ID: 8a4496aab219
Revises: 0025_cases_filing_year_idempotent_upsert
Create Date: 2026-08-24 18:33:31.429419
"""
from alembic import op
import sqlalchemy as sa

revision = '8a4496aab219'
down_revision = '0025_cases_filing_year_idempotent_upsert'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.create_table('case_entities',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('case_id', sa.Integer(), nullable=False),
        sa.Column('entity_text', sa.String(length=255), nullable=False),
        sa.Column('entity_label', sa.String(length=50), nullable=False),
        sa.Column('confidence', sa.Float(), nullable=True),
        sa.ForeignKeyConstraint(['case_id'], ['cases.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('case_id', 'entity_text', 'entity_label', name='uq_case_entity')
    )
    op.create_index('idx_case_entity_label', 'case_entities', ['entity_label'], unique=False)
    op.create_index(op.f('ix_case_entities_case_id'), 'case_entities', ['case_id'], unique=False)
    op.create_index(op.f('ix_case_entities_entity_label'), 'case_entities', ['entity_label'], unique=False)
    op.create_index(op.f('ix_case_entities_entity_text'), 'case_entities', ['entity_text'], unique=False)
    op.create_index(op.f('ix_case_entities_id'), 'case_entities', ['id'], unique=False)

def downgrade() -> None:
    op.drop_table('case_entities')
