"""Phase 3 tables: bail, BOLO, lockup, inquest, malkhana.

Revision ID: 003_phase3
Revises: 002_rls
Create Date: 2026-05-19
"""

from __future__ import annotations

from alembic import op

from app.models.tables import BailCondition, Bolo, InquestRecord, LockupEntry, MalkhanaItem

revision = "003_phase3"
down_revision = "002_rls"
branch_labels = None
depends_on = None

_STATION_ACCESS = """
    current_setting('app.bypass_rls', true) = 'true'
    OR COALESCE(NULLIF(current_setting('app.rank_level', true), '')::int, 0) >= 8
    OR (
        NULLIF(current_setting('app.station_id', true), '') IS NOT NULL
        AND station_id::text = current_setting('app.station_id', true)
    )
"""

_NEW_TABLES = (BailCondition, Bolo, LockupEntry, InquestRecord, MalkhanaItem)


def _enable_rls(table: str) -> None:
    op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
    op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY")
    op.execute(
        f"""
        CREATE POLICY {table}_rls_access ON {table}
        FOR ALL
        USING ({_STATION_ACCESS})
        WITH CHECK ({_STATION_ACCESS})
        """
    )


def upgrade() -> None:
    bind = op.get_bind()
    for model in _NEW_TABLES:
        model.__table__.create(bind, checkfirst=True)
    for model in _NEW_TABLES:
        _enable_rls(model.__tablename__)


def downgrade() -> None:
    for model in reversed(_NEW_TABLES):
        op.execute(f"DROP POLICY IF EXISTS {model.__tablename__}_rls_access ON {model.__tablename__}")
        model.__table__.drop(bind=op.get_bind(), checkfirst=True)
