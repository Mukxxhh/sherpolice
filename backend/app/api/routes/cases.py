"""Case CRUD — station scoped for field ranks."""

from __future__ import annotations

import uuid
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import Select, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import Alert, Case, CasePerson, FirAcknowledgment, Person, Station
from app.schemas.cases import CaseCreate, CaseOut, CaseUpdate, ZeroFirTransfer
from app.services.law_utils import law_applicable_for_incident
from app.services.priority_engine import calculate_priority_score, priority_level_from_score

router = APIRouter(prefix="/cases", tags=["cases"])


def _case_select_for_user(ctx: CurrentUserCtx) -> Select:
    q = select(Case).where(Case.is_deleted.is_(False))
    if ctx.rank_level < 8 and ctx.station_id:
        q = q.where(
            or_(
                Case.station_id == ctx.station_id,
                Case.fir_origin_station_id == ctx.station_id,
            )
        )
    return q


@router.get("", response_model=list[CaseOut])
async def list_cases(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> list[Case]:
    q = _case_select_for_user(ctx).order_by(Case.priority_score.desc(), Case.created_at.desc())
    q = q.limit(limit).offset(offset)
    res = await db.execute(q)
    return list(res.scalars().all())


@router.get("/priority-queue", response_model=list[CaseOut])
async def priority_queue(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(20, ge=1, le=100),
) -> list[Case]:
    q = _case_select_for_user(ctx).order_by(Case.priority_score.desc()).limit(limit)
    res = await db.execute(q)
    return list(res.scalars().all())


@router.post("", response_model=CaseOut, status_code=status.HTTP_201_CREATED)
async def create_case(
    body: CaseCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Case:
    if ctx.rank_level < 6 and ctx.user.rank != "WRITER":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient rank to create case")

    station_id = body.station_id or ctx.station_id
    if station_id is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "station_id required")
    if ctx.rank_level < 8 and station_id != ctx.station_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Cannot create for another station")

    law = law_applicable_for_incident(body.incident_date)
    reported = body.reported_date or date.today()
    prio = calculate_priority_score(
        sections_charged=body.sections_charged,
        reported_date=reported,
        victim_vulnerability_category=None,
        charge_sheet_deadline=None,
        is_uapa=body.is_uapa,
        is_pocso=body.is_pocso,
        trafficking_risk_score=body.trafficking_risk_score,
        is_sc_st_act=body.is_sc_st_act,
        victim_count=body.victim_count,
    )
    level = priority_level_from_score(prio)

    case = Case(
        id=uuid.uuid4(),
        fir_number=body.fir_number,
        case_number=f"SHER-{uuid.uuid4().hex[:10].upper()}",
        fir_origin_station_id=body.fir_origin_station_id or station_id,
        station_id=station_id,
        title=body.title,
        incident_date=body.incident_date,
        incident_time=body.incident_time,
        reported_date=reported,
        law_applicable=law,
        sections_charged=body.sections_charged,
        category=body.category,
        location=body.location,
        latitude=body.latitude,
        longitude=body.longitude,
        victim_count=body.victim_count,
        is_pocso=body.is_pocso,
        is_ndps=body.is_ndps,
        is_cybercrime=body.is_cybercrime,
        is_sc_st_act=body.is_sc_st_act,
        is_uapa=body.is_uapa,
        trafficking_risk_score=body.trafficking_risk_score,
        priority_score=prio,
        priority_level=level,
        assigned_io_id=ctx.id if ctx.rank_level >= 6 else None,
    )
    db.add(case)
    await db.flush()

    if body.fir_number:
        db.add(
            FirAcknowledgment(
                id=uuid.uuid4(),
                case_id=case.id,
                fir_number=body.fir_number,
                issued_by_id=ctx.id,
            )
        )

    if level in ("critical", "high") or body.is_pocso:
        db.add(
            Alert(
                id=uuid.uuid4(),
                station_id=station_id,
                alert_type="POCSO_CRITICAL" if body.is_pocso else "PRIORITY_CASE",
                severity="critical" if level == "critical" or body.is_pocso else "high",
                title=f"New {level} case registered",
                message=case.title,
                case_id=case.id,
            )
        )

    reported_deadline = reported + timedelta(days=60 if body.is_pocso else 90)
    case.charge_sheet_deadline = reported_deadline

    await db.commit()
    await db.refresh(case)

    try:
        from app.websocket.manager import manager

        await manager.broadcast(
            str(station_id),
            {
                "type": "case_created",
                "case_id": str(case.id),
                "title": case.title,
                "priority_level": case.priority_level,
                "fir_number": case.fir_number,
            },
        )
    except Exception:
        pass

    return case


@router.get("/{case_id}/persons")
async def list_case_persons(
    case_id: uuid.UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    q = _case_select_for_user(ctx).where(Case.id == case_id)
    if (await db.execute(q)).scalar_one_or_none() is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Case not found")
    res = await db.execute(
        select(CasePerson, Person.full_name)
        .join(Person, Person.id == CasePerson.person_id)
        .where(CasePerson.case_id == case_id)
    )
    return [
        {
            "id": str(cp.id),
            "person_id": str(cp.person_id),
            "full_name": name,
            "role": cp.role,
            "bail_status": cp.bail_status,
            "is_juvenile": cp.is_juvenile,
        }
        for cp, name in res.all()
    ]


@router.post("/{case_id}/transfer-zero-fir", response_model=CaseOut)
async def transfer_zero_fir(
    case_id: uuid.UUID,
    body: ZeroFirTransfer,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Case:
    if ctx.rank_level < 7:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Inspector rank required for Zero FIR transfer")
    q = _case_select_for_user(ctx).where(Case.id == case_id)
    case = (await db.execute(q)).scalar_one_or_none()
    if case is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Case not found")

    target = await db.get(Station, body.target_station_id)
    if target is None or not target.is_active:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid target station")

    if case.station_id == body.target_station_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Case already at target station")

    from_station = str(case.station_id)
    history = list(case.transfer_history or [])
    history.append(
        {
            "type": "zero_fir",
            "from_station_id": from_station,
            "to_station_id": str(body.target_station_id),
            "reason": body.reason,
            "transferred_at": datetime.now(timezone.utc).isoformat(),
            "transferred_by": str(ctx.id),
            "transferred_by_badge": ctx.badge_number,
        }
    )
    case.transfer_history = history
    case.fir_origin_station_id = case.fir_origin_station_id or case.station_id
    case.station_id = body.target_station_id
    case.status = "transferred_zero_fir"

    db.add(
        Alert(
            id=uuid.uuid4(),
            station_id=body.target_station_id,
            alert_type="ZERO_FIR_TRANSFER",
            severity="high",
            title="Zero FIR transferred to your station",
            message=f"{case.title} — {body.reason[:200]}",
            case_id=case.id,
        )
    )
    await db.commit()
    await db.refresh(case)
    return case


@router.get("/{case_id}", response_model=CaseOut)
async def get_case(
    case_id: uuid.UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Case:
    q = _case_select_for_user(ctx).where(Case.id == case_id)
    res = await db.execute(q)
    case = res.scalar_one_or_none()
    if case is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Case not found")
    return case


@router.put("/{case_id}", response_model=CaseOut)
async def update_case(
    case_id: uuid.UUID,
    body: CaseUpdate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Case:
    if ctx.rank_level < 6:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient rank")
    q = _case_select_for_user(ctx).where(Case.id == case_id)
    res = await db.execute(q)
    case = res.scalar_one_or_none()
    if case is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Case not found")

    data = body.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(case, k, v)

    prio = calculate_priority_score(
        sections_charged=case.sections_charged,
        reported_date=case.reported_date,
        victim_vulnerability_category=None,
        charge_sheet_deadline=case.charge_sheet_deadline,
        is_uapa=case.is_uapa,
        is_pocso=case.is_pocso,
        trafficking_risk_score=case.trafficking_risk_score,
        is_sc_st_act=case.is_sc_st_act,
        victim_count=case.victim_count,
    )
    case.priority_score = prio
    case.priority_level = priority_level_from_score(prio)

    await db.commit()
    await db.refresh(case)
    return case
