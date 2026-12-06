"""add is_provisional to advocates

Revision ID: 39726dbaf9eb
Revises: 8a4496aab219
Create Date: 2026-08-28 20:16:46.512495
"""
from alembic import op
import sqlalchemy as sa



revision = '39726dbaf9eb'
down_revision = '8a4496aab219'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('advocates', sa.Column('is_provisional', sa.Boolean(), server_default='true', nullable=False))
    op.create_index(op.f('ix_advocates_is_provisional'), 'advocates', ['is_provisional'], unique=False)

def downgrade() -> None:
    op.drop_index(op.f('ix_advocates_is_provisional'), table_name='advocates')
    op.drop_column('advocates', 'is_provisional')
