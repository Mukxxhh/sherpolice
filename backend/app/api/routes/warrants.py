"""Warrant tracker."""

from __future__ import annotations

import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import Warrant

router = APIRouter(prefix="/warrants", tags=["warrants"])


class WarrantCreate(BaseModel):
    case_id: uuid.UUID | None = None
    warrant_type: str = Field(max_length=30)
    warrant_number: str | None = None
    accused_name: str | None = None
    issued_by_court: str | None = None
    issued_date: date | None = None
    execution_deadline: date | None = None
    notes: str | None = None


class WarrantOut(BaseModel):
    id: uuid.UUID
    case_id: uuid.UUID | None
    station_id: uuid.UUID
    warrant_type: str | None
    warrant_number: str | None
    accused_name: str | None
    status: str
    execution_deadline: date | None
    issued_date: date | None

    model_config = {"from_attributes": True}


@router.get("", response_model=list[WarrantOut])
async def list_warrants(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    status_filter: str | None = Query(None, alias="status"),
) -> list[Warrant]:
    if ctx.station_id is None:
        return []
    q = select(Warrant).where(Warrant.station_id == ctx.station_id).order_by(Warrant.execution_deadline.asc())
    if status_filter:
        q = q.where(Warrant.status == status_filter)
    return list((await db.execute(q)).scalars().all())


@router.post("", response_model=WarrantOut)
async def create_warrant(
    body: WarrantCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Warrant:
    if ctx.rank_level < 6:
        raise HTTPException(403, "Insufficient rank")
    if ctx.station_id is None:
        raise HTTPException(400, "No station assigned")
    w = Warrant(
        id=uuid.uuid4(),
        station_id=ctx.station_id,
        case_id=body.case_id,
        warrant_type=body.warrant_type,
        warrant_number=body.warrant_number,
        accused_name=body.accused_name,
        issued_by_court=body.issued_by_court,
        issued_date=body.issued_date,
        execution_deadline=body.execution_deadline,
        assigned_to_id=ctx.id,
        notes=body.notes,
    )
    db.add(w)
    await db.commit()
    await db.refresh(w)
    return w


class WarrantStatusUpdate(BaseModel):
    status: str = Field(max_length=30)


@router.patch("/{warrant_id}", response_model=WarrantOut)
async def update_warrant_status(
    warrant_id: uuid.UUID,
    body: WarrantStatusUpdate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Warrant:
    if ctx.station_id is None:
        raise HTTPException(400, "No station")
    res = await db.execute(
        select(Warrant).where(Warrant.id == warrant_id, Warrant.station_id == ctx.station_id)
    )
    w = res.scalar_one_or_none()
    if w is None:
        raise HTTPException(404, "Warrant not found")
    w.status = body.status
    await db.commit()
    await db.refresh(w)
    return w
