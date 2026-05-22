"""Bail condition monitoring."""

from __future__ import annotations

import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import BailCondition

router = APIRouter(prefix="/bail", tags=["bail"])


class BailCreate(BaseModel):
    case_id: uuid.UUID | None = None
    person_id: uuid.UUID | None = None
    accused_name: str | None = None
    bail_type: str = "regular"
    conditions: str = Field(min_length=1)
    granted_date: date
    review_date: date | None = None


class BailOut(BaseModel):
    id: uuid.UUID
    case_id: uuid.UUID | None
    accused_name: str | None
    bail_type: str
    conditions: str
    granted_date: date
    review_date: date | None
    status: str

    model_config = {"from_attributes": True}


class BailStatusUpdate(BaseModel):
    status: str = Field(pattern="^(active|violated|completed|revoked)$")
    violation_notes: str | None = None


@router.get("", response_model=list[BailOut])
async def list_bail_conditions(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    status_filter: str | None = Query("active", alias="status"),
) -> list[BailCondition]:
    if ctx.station_id is None:
        return []
    q = (
        select(BailCondition)
        .where(BailCondition.station_id == ctx.station_id)
        .order_by(BailCondition.review_date.asc().nulls_last(), BailCondition.granted_date.desc())
    )
    if status_filter:
        q = q.where(BailCondition.status == status_filter)
    return list((await db.execute(q)).scalars().all())


@router.post("", response_model=BailOut, status_code=status.HTTP_201_CREATED)
async def create_bail_condition(
    body: BailCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BailCondition:
    if ctx.rank_level < 6:
        raise HTTPException(403, "Insufficient rank")
    if ctx.station_id is None:
        raise HTTPException(400, "No station assigned")
    row = BailCondition(
        id=uuid.uuid4(),
        station_id=ctx.station_id,
        case_id=body.case_id,
        person_id=body.person_id,
        accused_name=body.accused_name,
        bail_type=body.bail_type,
        conditions=body.conditions,
        granted_date=body.granted_date,
        review_date=body.review_date,
        created_by_id=ctx.id,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return row


@router.patch("/{bail_id}", response_model=BailOut)
async def update_bail_status(
    bail_id: uuid.UUID,
    body: BailStatusUpdate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> BailCondition:
    if ctx.station_id is None:
        raise HTTPException(400, "No station")
    res = await db.execute(
        select(BailCondition).where(
            BailCondition.id == bail_id,
            BailCondition.station_id == ctx.station_id,
        )
    )
    row = res.scalar_one_or_none()
    if row is None:
        raise HTTPException(404, "Bail record not found")
    row.status = body.status
    if body.violation_notes:
        row.violation_notes = body.violation_notes
    await db.commit()
    await db.refresh(row)
    return row
