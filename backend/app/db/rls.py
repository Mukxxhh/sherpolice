"""PostgreSQL row-level security session variables (Phase 1)."""

from __future__ import annotations

import uuid
from typing import Sequence

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

async def set_rls_bypass(session: AsyncSession) -> None:
    """Allow full access for migrations, bootstrap, and seed (local SET)."""
    await session.execute(text("SELECT set_config('app.bypass_rls', 'true', true)"))


async def clear_rls_context(session: AsyncSession) -> None:
    await session.execute(text("SELECT set_config('app.bypass_rls', 'false', true)"))
    await session.execute(text("SELECT set_config('app.station_id', '', true)"))
    await session.execute(text("SELECT set_config('app.rank_level', '0', true)"))
    await session.execute(text("SELECT set_config('app.district_ids', '', true)"))


async def set_rls_context(
    session: AsyncSession,
    *,
    rank_level: int,
    station_id: uuid.UUID | None,
    district_ids: Sequence[uuid.UUID] | None = None,
) -> None:
    """Bind officer context for RLS policies on cases, documents, tasks, gd_entries."""
    await clear_rls_context(session)
    await session.execute(
        text("SELECT set_config('app.rank_level', :level, true)"),
        {"level": str(rank_level)},
    )
    if station_id:
        await session.execute(
            text("SELECT set_config('app.station_id', :sid, true)"),
            {"sid": str(station_id)},
        )
    district_csv = _district_ids_csv(district_ids or [])
    if district_csv:
        await session.execute(
            text("SELECT set_config('app.district_ids', :dids, true)"),
            {"dids": district_csv},
        )


def _district_ids_csv(district_ids: Sequence[uuid.UUID]) -> str:
    return ",".join(str(d) for d in district_ids if d)
