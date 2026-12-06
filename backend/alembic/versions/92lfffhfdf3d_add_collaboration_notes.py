"""add collaboration notes

Revision ID: 92lfffhfdf3d
Revises: 91kfffhfdf2c
Create Date: 2026-08-30 08:35:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '92lfffhfdf3d'
down_revision = '91kfffhfdf2c'
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.create_table(
        'collaboration_notes',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('user_name', sa.String(length=100), nullable=False),
        sa.Column('text', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )

def downgrade() -> None:
    op.drop_table('collaboration_notes')
