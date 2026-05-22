"""Court calendar."""

from __future__ import annotations

import uuid
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import CourtDate

router = APIRouter(tags=["court-dates"])


class CourtDateCreate(BaseModel):
    case_id: uuid.UUID | None = None
    court_name: str | None = None
    court_type: str | None = None
    hearing_date: date
    purpose: str | None = None


class CourtDateOut(BaseModel):
    id: uuid.UUID
    case_id: uuid.UUID | None
    station_id: uuid.UUID
    court_name: str | None
    hearing_date: date
    purpose: str | None
    status: str

    model_config = {"from_attributes": True}


@router.get("/court-dates/upcoming", response_model=list[CourtDateOut])
async def upcoming_court_dates(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    days: int = Query(30, ge=1, le=90),
) -> list[CourtDate]:
    if ctx.station_id is None:
        return []
    until = date.today() + timedelta(days=days)
    q = (
        select(CourtDate)
        .where(
            CourtDate.station_id == ctx.station_id,
            CourtDate.hearing_date >= date.today(),
            CourtDate.hearing_date <= until,
            CourtDate.status == "upcoming",
        )
        .order_by(CourtDate.hearing_date.asc())
    )
    return list((await db.execute(q)).scalars().all())


@router.post("/court-dates", response_model=CourtDateOut)
async def create_court_date(
    body: CourtDateCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CourtDate:
    if ctx.station_id is None:
        raise HTTPException(400, "No station assigned")
    if ctx.rank_level < 6:
        raise HTTPException(403, "Insufficient rank")
    cd = CourtDate(
        id=uuid.uuid4(),
        station_id=ctx.station_id,
        case_id=body.case_id,
        court_name=body.court_name,
        court_type=body.court_type,
        hearing_date=body.hearing_date,
        purpose=body.purpose,
        io_id=ctx.id,
    )
    db.add(cd)
    await db.commit()
    await db.refresh(cd)
    return cd


class CourtDateComplete(BaseModel):
    outcome: str | None = None
    next_date: date | None = None


@router.patch("/court-dates/{court_date_id}", response_model=CourtDateOut)
async def complete_court_date(
    court_date_id: uuid.UUID,
    body: CourtDateComplete,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CourtDate:
    if ctx.station_id is None:
        raise HTTPException(400, "No station")
    res = await db.execute(
        select(CourtDate).where(
            CourtDate.id == court_date_id,
            CourtDate.station_id == ctx.station_id,
        )
    )
    cd = res.scalar_one_or_none()
    if cd is None:
        raise HTTPException(404, "Court date not found")
    cd.status = "completed"
    cd.outcome = body.outcome
    cd.next_date = body.next_date
    await db.commit()
    await db.refresh(cd)
    return cd
