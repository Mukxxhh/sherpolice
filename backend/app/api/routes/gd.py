"""General Diary routes."""

from __future__ import annotations

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import GdEntry
from app.schemas.gd import GdCreate, GdOut

router = APIRouter(prefix="/gd", tags=["gd"])


@router.get("", response_model=list[GdOut])
async def list_gd(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(50, ge=1, le=200),
) -> list[GdEntry]:
    if ctx.station_id is None:
        return []
    q = (
        select(GdEntry)
        .where(GdEntry.station_id == ctx.station_id, GdEntry.is_deleted.is_(False))
        .order_by(GdEntry.created_at.desc())
        .limit(limit)
    )
    res = await db.execute(q)
    return list(res.scalars().all())


@router.post("", response_model=GdOut, status_code=status.HTTP_201_CREATED)
async def create_gd(
    body: GdCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> GdEntry:
    if ctx.station_id is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No station assigned")

    year = datetime.now().year
    count = await db.scalar(
        select(func.count())
        .select_from(GdEntry)
        .where(GdEntry.station_id == ctx.station_id)
    )
    gd_number = f"GD/{int(count or 0) + 1:03d}/{year}"

    entry = GdEntry(
        id=uuid.uuid4(),
        station_id=ctx.station_id,
        gd_number=gd_number,
        entry_type=body.entry_type,
        summary=body.summary,
        entered_by_id=ctx.id,
        case_id=body.case_id,
    )
    db.add(entry)
    await db.commit()
    await db.refresh(entry)
    return entry
