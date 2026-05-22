"""PostgreSQL RLS on operational tables.

Revision ID: 002_rls
Revises: 001_initial
Create Date: 2026-05-19
"""

from __future__ import annotations

from alembic import op

revision = "002_rls"
down_revision = "001_initial"
branch_labels = None
depends_on = None

# Session vars (set per request in app.db.rls):
#   app.bypass_rls, app.station_id, app.rank_level, app.district_ids

_STATION_ACCESS = """
    current_setting('app.bypass_rls', true) = 'true'
    OR COALESCE(NULLIF(current_setting('app.rank_level', true), '')::int, 0) >= 8
    OR (
        NULLIF(current_setting('app.station_id', true), '') IS NOT NULL
        AND station_id::text = current_setting('app.station_id', true)
    )
"""

_CASES_ACCESS = """
    current_setting('app.bypass_rls', true) = 'true'
    OR COALESCE(NULLIF(current_setting('app.rank_level', true), '')::int, 0) >= 8
    OR (
        NULLIF(current_setting('app.station_id', true), '') IS NOT NULL
        AND (
            station_id::text = current_setting('app.station_id', true)
            OR fir_origin_station_id::text = current_setting('app.station_id', true)
        )
    )
"""


def _enable_rls(table: str, policy_sql: str) -> None:
    op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
    op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY")
    op.execute(
        f"""
        CREATE POLICY {table}_rls_access ON {table}
        FOR ALL
        USING ({policy_sql})
        WITH CHECK ({policy_sql})
        """
    )


def _disable_rls(table: str) -> None:
    op.execute(f"DROP POLICY IF EXISTS {table}_rls_access ON {table}")
    op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY")


def upgrade() -> None:
    _enable_rls("cases", _CASES_ACCESS)
    _enable_rls("documents", _STATION_ACCESS)
    _enable_rls("tasks", _STATION_ACCESS)
    _enable_rls("gd_entries", _STATION_ACCESS)


def downgrade() -> None:
    for table in ("gd_entries", "tasks", "documents", "cases"):
        _disable_rls(table)
