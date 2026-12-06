"""Add web3 wallet columns

Revision ID: 91kfffhfdf2c
Revises: 90jfffhfdf1b
Create Date: 2026-08-30 13:28:40.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '91kfffhfdf2c'
down_revision: Union[str, None] = '90jfffhfdf1b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    op.add_column('law_student_profiles', sa.Column('wallet_address', sa.String(length=42), nullable=True))
    op.add_column('bounty_tasks', sa.Column('escrow_tx_hash', sa.String(length=66), nullable=True))

def downgrade() -> None:
    op.drop_column('bounty_tasks', 'escrow_tx_hash')
    op.drop_column('law_student_profiles', 'wallet_address')
