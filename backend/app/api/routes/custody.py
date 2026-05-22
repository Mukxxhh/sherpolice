"""Lockup register, inquest records, malkhana (property room)."""

from __future__ import annotations

import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import InquestRecord, LockupEntry, MalkhanaItem

router = APIRouter(prefix="/custody", tags=["custody"])


class LockupCreate(BaseModel):
    detainee_name: str = Field(min_length=1)
    case_id: uuid.UUID | None = None
    person_id: uuid.UUID | None = None
    cell_number: str | None = None
    medical_flags: str | None = None
    notes: str | None = None


class LockupOut(BaseModel):
    id: uuid.UUID
    detainee_name: str
    cell_number: str | None
    in_time: datetime
    out_time: datetime | None
    status: str

    model_config = {"from_attributes": True}


class InquestCreate(BaseModel):
    deceased_name: str = Field(min_length=1)
    inquest_date: date
    case_id: uuid.UUID | None = None
    magistrate_name: str | None = None
    place_of_death: str | None = None
    notes: str | None = None


class InquestOut(BaseModel):
    id: uuid.UUID
    deceased_name: str
    inquest_date: date
    status: str
    magistrate_name: str | None

    model_config = {"from_attributes": True}


class MalkhanaCreate(BaseModel):
    item_description: str = Field(min_length=1)
    case_id: uuid.UUID | None = None
    seized_date: date | None = None
    storage_location: str | None = None
    quantity: str | None = None
    chain_notes: str | None = None


class MalkhanaOut(BaseModel):
    id: uuid.UUID
    item_description: str
    seized_date: date
    storage_location: str | None
    status: str

    model_config = {"from_attributes": True}


def _require_station(ctx: CurrentUserCtx) -> uuid.UUID:
    if ctx.station_id is None:
        raise HTTPException(400, "No station assigned")
    return ctx.station_id


@router.get("/lockup", response_model=list[LockupOut])
async def list_lockup(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[LockupEntry]:
    sid = _require_station(ctx)
    q = (
        select(LockupEntry)
        .where(LockupEntry.station_id == sid, LockupEntry.status == "in_custody")
        .order_by(LockupEntry.in_time.desc())
    )
    return list((await db.execute(q)).scalars().all())


@router.post("/lockup", response_model=LockupOut, status_code=status.HTTP_201_CREATED)
async def admit_lockup(
    body: LockupCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LockupEntry:
    if ctx.rank_level < 5:
        raise HTTPException(403, "Insufficient rank")
    entry = LockupEntry(
        id=uuid.uuid4(),
        station_id=_require_station(ctx),
        case_id=body.case_id,
        person_id=body.person_id,
        detainee_name=body.detainee_name.strip(),
        cell_number=body.cell_number,
        medical_flags=body.medical_flags,
        notes=body.notes,
        entered_by_id=ctx.id,
    )
    db.add(entry)
    await db.commit()
    await db.refresh(entry)
    return entry


@router.post("/lockup/{entry_id}/release", response_model=LockupOut)
async def release_lockup(
    entry_id: uuid.UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> LockupEntry:
    sid = _require_station(ctx)
    res = await db.execute(
        select(LockupEntry).where(LockupEntry.id == entry_id, LockupEntry.station_id == sid)
    )
    entry = res.scalar_one_or_none()
    if entry is None:
        raise HTTPException(404, "Entry not found")
    entry.status = "released"
    entry.out_time = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(entry)
    return entry


@router.get("/inquest", response_model=list[InquestOut])
async def list_inquest(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[InquestRecord]:
    sid = _require_station(ctx)
    q = (
        select(InquestRecord)
        .where(InquestRecord.station_id == sid)
        .order_by(InquestRecord.inquest_date.asc())
    )
    return list((await db.execute(q)).scalars().all())


@router.post("/inquest", response_model=InquestOut, status_code=status.HTTP_201_CREATED)
async def create_inquest(
    body: InquestCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> InquestRecord:
    if ctx.rank_level < 6:
        raise HTTPException(403, "Insufficient rank")
    rec = InquestRecord(
        id=uuid.uuid4(),
        station_id=_require_station(ctx),
        case_id=body.case_id,
        deceased_name=body.deceased_name.strip(),
        inquest_date=body.inquest_date,
        magistrate_name=body.magistrate_name,
        place_of_death=body.place_of_death,
        notes=body.notes,
        io_id=ctx.id,
    )
    db.add(rec)
    await db.commit()
    await db.refresh(rec)
    return rec


@router.get("/malkhana", response_model=list[MalkhanaOut])
async def list_malkhana(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[MalkhanaItem]:
    sid = _require_station(ctx)
    q = (
        select(MalkhanaItem)
        .where(MalkhanaItem.station_id == sid, MalkhanaItem.status == "in_custody")
        .order_by(MalkhanaItem.seized_date.desc())
    )
    return list((await db.execute(q)).scalars().all())


@router.post("/malkhana", response_model=MalkhanaOut, status_code=status.HTTP_201_CREATED)
async def register_malkhana_item(
    body: MalkhanaCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MalkhanaItem:
    if ctx.rank_level < 5:
        raise HTTPException(403, "Insufficient rank")
    item = MalkhanaItem(
        id=uuid.uuid4(),
        station_id=_require_station(ctx),
        case_id=body.case_id,
        item_description=body.item_description.strip(),
        seized_date=body.seized_date or date.today(),
        storage_location=body.storage_location,
        quantity=body.quantity,
        chain_notes=body.chain_notes,
        registered_by_id=ctx.id,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item
