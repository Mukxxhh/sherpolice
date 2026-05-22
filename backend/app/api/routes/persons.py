"""Person search and case linking."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import Case, CasePerson, Person
from app.schemas.persons import CasePersonLink, CasePersonOut, PersonCreate, PersonOut

router = APIRouter(prefix="/persons", tags=["persons"])


@router.get("/search", response_model=list[PersonOut])
async def search_persons(
    q: str = Query(..., min_length=2),
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(25, ge=1, le=100),
) -> list[Person]:
    _ = ctx
    pattern = f"%{q.strip()}%"
    res = await db.execute(
        select(Person)
        .where(
            or_(
                Person.full_name.ilike(pattern),
                Person.father_name.ilike(pattern),
            ),
        )
        .order_by(Person.full_name)
        .limit(limit)
    )
    return list(res.scalars().all())


@router.post("", response_model=PersonOut, status_code=status.HTTP_201_CREATED)
async def create_person(
    body: PersonCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Person:
    if ctx.rank_level < 5:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient rank")
    person = Person(
        id=uuid.uuid4(),
        full_name=body.full_name.strip(),
        aliases=body.aliases,
        date_of_birth=body.date_of_birth,
        gender=body.gender,
        address=body.address,
        father_name=body.father_name,
    )
    db.add(person)
    await db.commit()
    await db.refresh(person)
    return person


@router.post("/cases/{case_id}/link", response_model=CasePersonOut)
async def link_person_to_case(
    case_id: uuid.UUID,
    body: CasePersonLink,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if ctx.rank_level < 6:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient rank")
    case = await db.get(Case, case_id)
    if case is None or case.is_deleted:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Case not found")
    if ctx.rank_level < 8 and ctx.station_id and case.station_id != ctx.station_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Case not in your station")

    person = await db.get(Person, body.person_id)
    if person is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Person not found")

    existing = await db.scalar(
        select(func.count())
        .select_from(CasePerson)
        .where(
            CasePerson.case_id == case_id,
            CasePerson.person_id == body.person_id,
            CasePerson.role == body.role,
        )
    )
    if existing:
        raise HTTPException(status.HTTP_409_CONFLICT, "Person already linked with this role")

    link = CasePerson(
        id=uuid.uuid4(),
        case_id=case_id,
        person_id=body.person_id,
        role=body.role,
        bail_status=body.bail_status,
        is_juvenile=body.is_juvenile,
        notes=body.notes,
    )
    db.add(link)
    await db.commit()
    await db.refresh(link)
    return {
        "id": link.id,
        "case_id": link.case_id,
        "person_id": link.person_id,
        "role": link.role,
        "person_name": person.full_name,
        "bail_status": link.bail_status,
    }


@router.get("/{person_id}", response_model=PersonOut)
async def get_person(
    person_id: uuid.UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Person:
    _ = ctx
    person = await db.get(Person, person_id)
    if person is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Person not found")
    return person


@router.get("/{person_id}/cases", response_model=list[CasePersonOut])
async def person_cases(
    person_id: uuid.UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    _ = ctx
    res = await db.execute(
        select(CasePerson, Person.full_name)
        .join(Person, Person.id == CasePerson.person_id)
        .where(CasePerson.person_id == person_id)
    )
    out: list[dict] = []
    for cp, name in res.all():
        out.append(
            {
                "id": cp.id,
                "case_id": cp.case_id,
                "person_id": cp.person_id,
                "role": cp.role,
                "person_name": name,
                "bail_status": cp.bail_status,
            }
        )
    return out
