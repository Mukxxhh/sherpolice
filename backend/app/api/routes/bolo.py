"""BOLO (Be On Look Out) alerts."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import Bolo

router = APIRouter(prefix="/bolo", tags=["bolo"])


class BoloCreate(BaseModel):
    subject_name: str = Field(min_length=1)
    description: str = Field(min_length=1)
    person_id: uuid.UUID | None = None
    last_seen_location: str | None = None
    alert_level: str = "medium"


class BoloOut(BaseModel):
    id: uuid.UUID
    subject_name: str
    description: str
    alert_level: str
    status: str
    last_seen_location: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


@router.get("", response_model=list[BoloOut])
async def list_bolos(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    status_filter: str | None = Query(None, alias="status"),
) -> list[Bolo]:
    if ctx.station_id is None:
        return []
    q = select(Bolo).where(Bolo.station_id == ctx.station_id).order_by(Bolo.created_at.desc())
    if status_filter:
        q = q.where(Bolo.status == status_filter)
    return list((await db.execute(q)).scalars().all())


@router.post("", response_model=BoloOut, status_code=status.HTTP_201_CREATED)
async def create_bolo(
    body: BoloCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Bolo:
    if ctx.rank_level < 5:
        raise HTTPException(403, "Insufficient rank")
    if ctx.station_id is None:
        raise HTTPException(400, "No station assigned")
    bolo = Bolo(
        id=uuid.uuid4(),
        station_id=ctx.station_id,
        person_id=body.person_id,
        subject_name=body.subject_name.strip(),
        description=body.description.strip(),
        last_seen_location=body.last_seen_location,
        alert_level=body.alert_level,
        issued_by_id=ctx.id,
    )
    db.add(bolo)
    await db.commit()
    await db.refresh(bolo)
    return bolo


@router.post("/{bolo_id}/resolve")
async def resolve_bolo(
    bolo_id: uuid.UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if ctx.station_id is None:
        raise HTTPException(400, "No station")
    res = await db.execute(
        select(Bolo).where(Bolo.id == bolo_id, Bolo.station_id == ctx.station_id)
    )
    bolo = res.scalar_one_or_none()
    if bolo is None:
        raise HTTPException(404, "BOLO not found")
    bolo.status = "located"
    bolo.expires_at = datetime.now(timezone.utc)
    await db.commit()
    return {"status": "ok", "id": str(bolo_id)}
