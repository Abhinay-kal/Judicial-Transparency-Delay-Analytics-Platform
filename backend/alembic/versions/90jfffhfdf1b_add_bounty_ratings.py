"""Add bounty ratings

Revision ID: 90jfffhfdf1b
Revises: 89iffhfecf0a
Create Date: 2026-08-30 12:52:40.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '90jfffhfdf1b'
down_revision: Union[str, None] = '89iffhfecf0a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.add_column('law_student_profiles', sa.Column('total_ratings_count', sa.Integer(), nullable=False, server_default='0'))
    op.add_column('bounty_tasks', sa.Column('donor_rating', sa.Float(), nullable=True))
    op.add_column('bounty_tasks', sa.Column('donor_review_text', sa.Text(), nullable=True))
    op.add_column('bounty_tasks', sa.Column('rated_at', sa.DateTime(timezone=True), nullable=True))

def downgrade() -> None:
    op.drop_column('bounty_tasks', 'rated_at')
    op.drop_column('bounty_tasks', 'donor_review_text')
    op.drop_column('bounty_tasks', 'donor_rating')
    op.drop_column('law_student_profiles', 'total_ratings_count')
