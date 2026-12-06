"""Add bounty models

Revision ID: 89iffhfecf0a
Revises: 78hffhfdce9f
Create Date: 2026-08-30 12:36:10.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '89iffhfecf0a'
down_revision: Union[str, None] = '78hffhfdce9f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('law_student_profiles',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('student_uid', sa.String(length=36), nullable=True),
    sa.Column('full_name', sa.String(length=255), nullable=False),
    sa.Column('email', sa.String(length=255), nullable=False),
    sa.Column('university', sa.String(length=255), nullable=False),
    sa.Column('graduation_year', sa.Integer(), nullable=False),
    sa.Column('is_verified', sa.Boolean(), nullable=False),
    sa.Column('student_id_url', sa.Text(), nullable=True),
    sa.Column('total_earned_inr', sa.Float(), nullable=False),
    sa.Column('tasks_completed', sa.Integer(), nullable=False),
    sa.Column('rating', sa.Float(), nullable=False),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('student_uid')
    )
    op.create_index(op.f('ix_law_student_profiles_email'), 'law_student_profiles', ['email'], unique=True)
    op.create_index(op.f('ix_law_student_profiles_is_verified'), 'law_student_profiles', ['is_verified'], unique=False)

    op.create_table('bounty_tasks',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('task_uid', sa.String(length=36), nullable=True),
    sa.Column('case_id', sa.Integer(), nullable=False),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('description', sa.Text(), nullable=False),
    sa.Column('reward_amount_inr', sa.Float(), nullable=False),
    sa.Column('estimated_hours', sa.Float(), nullable=True),
    sa.Column('status', sa.String(length=50), nullable=False),
    sa.Column('claimed_by_student_id', sa.Integer(), nullable=True),
    sa.Column('claimed_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('funded_by_donor_email', sa.String(length=255), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['case_id'], ['cases.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['claimed_by_student_id'], ['law_student_profiles.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('task_uid')
    )
    op.create_index('idx_bounty_case_status', 'bounty_tasks', ['case_id', 'status'], unique=False)
    op.create_index('idx_bounty_student', 'bounty_tasks', ['claimed_by_student_id'], unique=False)

    op.create_table('bounty_task_submissions',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('task_id', sa.Integer(), nullable=False),
    sa.Column('student_id', sa.Integer(), nullable=False),
    sa.Column('submission_text', sa.Text(), nullable=True),
    sa.Column('document_url', sa.Text(), nullable=True),
    sa.Column('status', sa.String(length=50), nullable=False),
    sa.Column('reviewed_by_admin_id', sa.Integer(), nullable=True),
    sa.Column('review_feedback', sa.Text(), nullable=True),
    sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('is_deleted', sa.Boolean(), nullable=False),
    sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True),
    sa.ForeignKeyConstraint(['student_id'], ['law_student_profiles.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['task_id'], ['bounty_tasks.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_submission_task_status', 'bounty_task_submissions', ['task_id', 'status'], unique=False)

def downgrade() -> None:
    op.drop_table('bounty_task_submissions')
    op.drop_table('bounty_tasks')
    op.drop_table('law_student_profiles')
