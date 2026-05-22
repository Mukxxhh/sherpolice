"""Initial schema — all ORM models.

Revision ID: 001_initial
Revises:
Create Date: 2026-05-19
"""

from __future__ import annotations

from alembic import op

import app.models  # noqa: F401
from app.db.base import Base

revision = "001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    Base.metadata.create_all(bind=bind)


def downgrade() -> None:
    bind = op.get_bind()
    Base.metadata.drop_all(bind=bind)
