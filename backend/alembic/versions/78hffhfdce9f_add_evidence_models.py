"""Add evidence models

Revision ID: 78hffhfdce9f
Revises: 67gffgfece8f
Create Date: 2026-08-30 12:18:10.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '78hffhfdce9f'
down_revision: Union[str, None] = '67gffgfece8f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('secure_evidence',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('evidence_uid', sa.String(length=36), nullable=True),
    sa.Column('case_id', sa.Integer(), nullable=False),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('description', sa.Text(), nullable=True),
    sa.Column('sha256_hash', sa.String(length=64), nullable=False),
    sa.Column('ipfs_cid', sa.String(length=255), nullable=True),
    sa.Column('file_mime_type', sa.String(length=100), nullable=False),
    sa.Column('file_size_bytes', sa.Integer(), nullable=False),
    sa.Column('submitter_role', sa.String(length=50), nullable=False),
    sa.Column('is_encrypted', sa.Boolean(), nullable=False),
    sa.Column('status', sa.String(length=50), nullable=False),
    sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('metadata_json', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['case_id'], ['cases.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('evidence_uid')
    )
    op.create_index('idx_evidence_case_status', 'secure_evidence', ['case_id', 'status'], unique=False)
    op.create_index('idx_evidence_ipfs_cid', 'secure_evidence', ['ipfs_cid'], unique=False)
    op.create_index(op.f('ix_secure_evidence_sha256_hash'), 'secure_evidence', ['sha256_hash'], unique=False)

def downgrade() -> None:
    op.drop_table('secure_evidence')
