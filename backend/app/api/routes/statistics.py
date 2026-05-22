"""Station statistics."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import Alert, Case, GdEntry, Task

router = APIRouter(prefix="/statistics", tags=["statistics"])


@router.get("/station")
async def station_statistics(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if ctx.station_id is None:
        raise HTTPException(400, "No station assigned")
    sid = ctx.station_id

    total_cases = await db.scalar(
        select(func.count()).select_from(Case).where(Case.station_id == sid, Case.is_deleted.is_(False))
    )
    critical = await db.scalar(
        select(func.count())
        .select_from(Case)
        .where(
            Case.station_id == sid,
            Case.is_deleted.is_(False),
            Case.priority_level == "critical",
        )
    )
    open_tasks = await db.scalar(
        select(func.count()).select_from(Task).where(Task.station_id == sid, Task.status == "open")
    )
    unread_alerts = await db.scalar(
        select(func.count()).select_from(Alert).where(Alert.station_id == sid, Alert.is_read.is_(False))
    )
    gd_today = await db.scalar(
        select(func.count())
        .select_from(GdEntry)
        .where(GdEntry.station_id == sid, GdEntry.is_deleted.is_(False))
    )

    return {
        "station_id": str(sid),
        "total_cases": int(total_cases or 0),
        "critical_cases": int(critical or 0),
        "open_tasks": int(open_tasks or 0),
        "unread_alerts": int(unread_alerts or 0),
        "gd_entries": int(gd_today or 0),
        "advisory": "Advisory only — IO/SHO is legally responsible for all decisions.",
    }
