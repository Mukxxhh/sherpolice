"""Active alerts."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import Alert

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("/active")
async def active_alerts(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(50, ge=1, le=200),
) -> dict:
    if ctx.station_id is None:
        return {"count": 0, "items": []}

    q = (
        select(Alert)
        .where(Alert.station_id == ctx.station_id)
        .order_by(Alert.created_at.desc())
        .limit(limit)
    )
    rows = (await db.execute(q)).scalars().all()
    return {
        "count": len(rows),
        "items": [
            {
                "id": str(a.id),
                "alert_type": a.alert_type,
                "severity": a.severity,
                "title": a.title,
                "message": a.message,
                "case_id": str(a.case_id) if a.case_id else None,
                "is_read": a.is_read,
                "created_at": a.created_at.isoformat(),
            }
            for a in rows
        ],
    }


@router.post("/{alert_id}/read")
async def mark_alert_read(
    alert_id: uuid.UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    res = await db.execute(
        select(Alert).where(Alert.id == alert_id, Alert.station_id == ctx.station_id)
    )
    alert = res.scalar_one_or_none()
    if alert is None:
        return {"status": "not_found"}
    alert.is_read = True
    alert.read_by_id = ctx.id
    alert.read_at = datetime.now(timezone.utc)
    await db.commit()
    return {"status": "ok", "id": str(alert_id)}
