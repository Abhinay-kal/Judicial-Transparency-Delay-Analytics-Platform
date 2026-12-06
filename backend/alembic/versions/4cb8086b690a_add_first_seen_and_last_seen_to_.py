"""add first_seen and last_seen to advocates

Revision ID: 4cb8086b690a
Revises: 39726dbaf9eb
Create Date: 2026-08-29 06:33:35.519252
"""
from alembic import op
import sqlalchemy as sa



revision = '4cb8086b690a'
down_revision = '39726dbaf9eb'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('advocates', sa.Column('first_seen', sa.DateTime(timezone=True), nullable=True))
    op.add_column('advocates', sa.Column('last_seen', sa.DateTime(timezone=True), nullable=True))

def downgrade() -> None:
    op.drop_column('advocates', 'last_seen')
    op.drop_column('advocates', 'first_seen')
