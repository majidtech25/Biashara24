"""Waiter PINs for the till's number pad (Majid, 2026-11-30).

Revision ID: 0014_waiter_pins
Revises: 0013_no_kitchen_accounts
Create Date: 2026-11-30
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0014_waiter_pins"
down_revision: Union[str, Sequence[str], None] = "0013_no_kitchen_accounts"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    if "pin_lookup" in {c["name"] for c in sa.inspect(op.get_bind()).get_columns("users")}:
        return
    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("pin_lookup", sa.String(64), nullable=True))
        batch.create_unique_constraint("uq_users_pin_lookup", ["pin_lookup"])


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.drop_constraint("uq_users_pin_lookup", type_="unique")
        batch.drop_column("pin_lookup")
