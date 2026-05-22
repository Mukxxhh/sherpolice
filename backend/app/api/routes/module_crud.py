"""Phase 7 module CRUD — lockup, inquest, malkhana, mediation, compensation, reports, FIR ack, remand, templates."""

from __future__ import annotations

import uuid
from datetime import date, datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import (
    DailyCrimeReport,
    DocumentTemplate,
    FirAcknowledgment,
    InquestRecord,
    LockupEntry,
    MalkhanaItem,
    MediationCase,
    RemandHistory,
    VictimCompensationClaim,
)
from app.services.pdf_export import render_pdf_stub

router = APIRouter(prefix="/modules", tags=["module-crud"])
ADVISORY = "Advisory only — IO/SHO is legally responsible for all decisions."
LOCKUP_47A = "BNSS s.47A — inform detainee of grounds, right to bail, and legal aid."


def _station_required(ctx: CurrentUserCtx) -> UUID:
    if not ctx.station_id:
        raise HTTPException(400, "No station context")
    return ctx.station_id


# --- Lockup (47A rights banner) ---
class LockupIn(BaseModel):
    detainee_name: str
    cell_number: str | None = None
    case_id: UUID | None = None
    medical_flags: str | None = None
    notes: str | None = None


@router.get("/lockup/entries")
async def list_lockup(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    sid = _station_required(ctx)
    rows = (
        await db.execute(
            select(LockupEntry).where(LockupEntry.station_id == sid).order_by(LockupEntry.in_time.desc()).limit(100)
        )
    ).scalars().all()
    return {
        "items": [
            {
                "id": str(r.id),
                "detainee_name": r.detainee_name,
                "cell_number": r.cell_number,
                "status": r.status,
                "in_time": r.in_time.isoformat() if r.in_time else None,
            }
            for r in rows
        ],
        "rights_banner": LOCKUP_47A,
        "advisory": ADVISORY,
    }


@router.post("/lockup/entries", status_code=status.HTTP_201_CREATED)
async def create_lockup(
    body: LockupIn,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    sid = _station_required(ctx)
    entry = LockupEntry(
        station_id=sid,
        detainee_name=body.detainee_name,
        cell_number=body.cell_number,
        case_id=body.case_id,
        medical_flags=body.medical_flags,
        notes=body.notes,
        entered_by_id=ctx.id,
    )
    db.add(entry)
    await db.commit()
    await db.refresh(entry)
    return {"id": str(entry.id), "rights_banner": LOCKUP_47A, "advisory": ADVISORY}


@router.post("/lockup/entries/{entry_id}/release")
async def release_lockup(
    entry_id: UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    sid = _station_required(ctx)
    entry = (
        await db.execute(
            select(LockupEntry).where(LockupEntry.id == entry_id, LockupEntry.station_id == sid)
        )
    ).scalar_one_or_none()
    if entry is None:
        raise HTTPException(404, "Lock-up entry not found")
    entry.status = "released"
    entry.out_time = datetime.now(timezone.utc)
    await db.commit()
    return {"id": str(entry.id), "status": entry.status, "advisory": ADVISORY}


# --- Inquest ---
class InquestIn(BaseModel):
    deceased_name: str
    inquest_date: date
    magistrate_name: str | None = None
    place_of_death: str | None = None
    case_id: UUID | None = None


@router.get("/inquest/records")
async def list_inquest(ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    sid = _station_required(ctx)
    rows = (await db.execute(select(InquestRecord).where(InquestRecord.station_id == sid).limit(100))).scalars().all()
    return {"items": [{"id": str(r.id), "deceased_name": r.deceased_name, "status": r.status} for r in rows], "advisory": ADVISORY}


@router.post("/inquest/records", status_code=status.HTTP_201_CREATED)
async def create_inquest(
    body: InquestIn, ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    sid = _station_required(ctx)
    rec = InquestRecord(
        station_id=sid,
        deceased_name=body.deceased_name,
        inquest_date=body.inquest_date,
        magistrate_name=body.magistrate_name,
        place_of_death=body.place_of_death,
        case_id=body.case_id,
        io_id=ctx.id,
    )
    db.add(rec)
    await db.commit()
    return {"id": str(rec.id), "advisory": ADVISORY}


# --- Malkhana ---
class MalkhanaIn(BaseModel):
    item_description: str
    case_id: UUID | None = None
    storage_location: str | None = None
    quantity: str | None = None


@router.get("/malkhana/items")
async def list_malkhana(ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    sid = _station_required(ctx)
    rows = (await db.execute(select(MalkhanaItem).where(MalkhanaItem.station_id == sid).limit(100))).scalars().all()
    return {"items": [{"id": str(r.id), "item_description": r.item_description, "status": r.status} for r in rows], "advisory": ADVISORY}


@router.post("/malkhana/items", status_code=status.HTTP_201_CREATED)
async def create_malkhana(
    body: MalkhanaIn, ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    sid = _station_required(ctx)
    item = MalkhanaItem(station_id=sid, item_description=body.item_description, case_id=body.case_id,
                        storage_location=body.storage_location, quantity=body.quantity, registered_by_id=ctx.id)
    db.add(item)
    await db.commit()
    return {"id": str(item.id), "advisory": ADVISORY}


# --- Mediation ---
class MediationIn(BaseModel):
    parties_summary: str = Field(min_length=3)
    case_id: UUID | None = None
    scheduled_date: date | None = None


@router.get("/mediation/cases")
async def list_mediation(ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    sid = _station_required(ctx)
    rows = (await db.execute(select(MediationCase).where(MediationCase.station_id == sid).limit(100))).scalars().all()
    return {"items": [{"id": str(r.id), "parties_summary": r.parties_summary, "status": r.status} for r in rows], "advisory": ADVISORY}


@router.post("/mediation/cases", status_code=status.HTTP_201_CREATED)
async def create_mediation(
    body: MediationIn, ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    sid = _station_required(ctx)
    row = MediationCase(station_id=sid, parties_summary=body.parties_summary, case_id=body.case_id,
                        scheduled_date=body.scheduled_date, mediator_id=ctx.id)
    db.add(row)
    await db.commit()
    return {"id": str(row.id), "advisory": ADVISORY}


# --- Victim compensation ---
class CompensationIn(BaseModel):
    victim_display: str
    amount_requested: float | None = None
    case_id: UUID | None = None
    scheme_code: str | None = None


@router.get("/victim-compensation/claims")
async def list_compensation(ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    sid = _station_required(ctx)
    rows = (await db.execute(select(VictimCompensationClaim).where(VictimCompensationClaim.station_id == sid).limit(100))).scalars().all()
    return {"items": [{"id": str(r.id), "victim_display": r.victim_display, "status": r.status} for r in rows], "advisory": ADVISORY}


@router.post("/victim-compensation/claims", status_code=status.HTTP_201_CREATED)
async def create_compensation(
    body: CompensationIn, ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    sid = _station_required(ctx)
    from decimal import Decimal
    row = VictimCompensationClaim(
        station_id=sid,
        victim_display=body.victim_display,
        amount_requested=Decimal(str(body.amount_requested)) if body.amount_requested else None,
        case_id=body.case_id,
        scheme_code=body.scheme_code,
    )
    db.add(row)
    await db.commit()
    return {"id": str(row.id), "advisory": ADVISORY}


# --- Daily crime report ---
class DailyReportIn(BaseModel):
    report_date: date
    summary: str
    fir_registered: int = 0
    gd_entries: int = 0
    arrests: int = 0


@router.get("/daily-report/reports")
async def list_daily_reports(ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    sid = _station_required(ctx)
    rows = (await db.execute(select(DailyCrimeReport).where(DailyCrimeReport.station_id == sid).limit(60))).scalars().all()
    return {"items": [{"id": str(r.id), "report_date": r.report_date.isoformat(), "summary": r.summary[:120]} for r in rows], "advisory": ADVISORY}


@router.post("/daily-report/reports", status_code=status.HTTP_201_CREATED)
async def create_daily_report(
    body: DailyReportIn, ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    sid = _station_required(ctx)
    row = DailyCrimeReport(station_id=sid, report_date=body.report_date, summary=body.summary,
                           fir_registered=body.fir_registered, gd_entries=body.gd_entries, arrests=body.arrests,
                           submitted_by_id=ctx.id)
    db.add(row)
    await db.commit()
    return {"id": str(row.id), "advisory": ADVISORY}


# --- FIR acknowledgment (BNSS) ---
class FirAckIn(BaseModel):
    case_id: UUID
    fir_number: str
    complainant_name: str | None = None
    complainant_phone: str | None = None
    physical_copy_given: bool = False


@router.get("/fir-ack/records")
async def list_fir_ack(ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    sid = _station_required(ctx)
    rows = (await db.execute(select(FirAcknowledgment).limit(50))).scalars().all()
    _ = sid
    return {
        "items": [{"id": str(r.id), "fir_number": r.fir_number, "issued_at": r.issued_at.isoformat()} for r in rows],
        "bnss_note": "BNSS FIR acknowledgment copy to complainant",
        "advisory": ADVISORY,
    }


@router.post("/fir-ack/records", status_code=status.HTTP_201_CREATED)
async def create_fir_ack(
    body: FirAckIn, ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    _station_required(ctx)
    row = FirAcknowledgment(
        case_id=body.case_id,
        fir_number=body.fir_number,
        complainant_name=body.complainant_name,
        complainant_phone=body.complainant_phone,
        issued_by_id=ctx.id,
        physical_copy_given=body.physical_copy_given,
    )
    db.add(row)
    await db.commit()
    return {"id": str(row.id), "bnss_note": "BNSS FIR acknowledgment issued", "advisory": ADVISORY}


# --- Remand history ---
class RemandIn(BaseModel):
    case_id: UUID
    remand_date: date
    days_granted: int = Field(ge=0, le=90)
    court_name: str | None = None
    notes: str | None = None


@router.get("/remand/history")
async def list_remand(ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    sid = _station_required(ctx)
    rows = (await db.execute(select(RemandHistory).where(RemandHistory.station_id == sid).limit(100))).scalars().all()
    return {"items": [{"id": str(r.id), "case_id": str(r.case_id), "remand_date": r.remand_date.isoformat()} for r in rows], "advisory": ADVISORY}


@router.post("/remand/history", status_code=status.HTTP_201_CREATED)
async def create_remand(
    body: RemandIn, ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    sid = _station_required(ctx)
    row = RemandHistory(station_id=sid, case_id=body.case_id, remand_date=body.remand_date,
                        days_granted=body.days_granted, court_name=body.court_name, notes=body.notes)
    db.add(row)
    await db.commit()
    return {"id": str(row.id), "advisory": ADVISORY}


# --- Document templates + PDF ---
class TemplateIn(BaseModel):
    code: str
    title: str
    body_template: str
    law_type: str | None = None


@router.get("/templates/list")
async def list_templates(ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> dict:
    q = select(DocumentTemplate).where(DocumentTemplate.is_active.is_(True))
    if ctx.station_id:
        q = q.where((DocumentTemplate.station_id == ctx.station_id) | (DocumentTemplate.station_id.is_(None)))
    rows = (await db.execute(q.limit(100))).scalars().all()
    return {"items": [{"id": str(r.id), "code": r.code, "title": r.title} for r in rows], "advisory": ADVISORY}


@router.post("/templates/list", status_code=status.HTTP_201_CREATED)
async def create_template(
    body: TemplateIn, ctx: CurrentUserCtx = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> dict:
    row = DocumentTemplate(code=body.code, title=body.title, body_template=body.body_template,
                           law_type=body.law_type, station_id=ctx.station_id)
    db.add(row)
    await db.commit()
    return {"id": str(row.id), "advisory": ADVISORY}


@router.get("/templates/{template_id}/export.pdf")
async def export_template_pdf(
    template_id: UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    res = await db.execute(select(DocumentTemplate).where(DocumentTemplate.id == template_id))
    tpl = res.scalar_one_or_none()
    if tpl is None:
        raise HTTPException(404, "Template not found")
    pdf_b64 = render_pdf_stub(tpl.title, tpl.body_template)
    return {"filename": f"{tpl.code}.pdf", "content_base64": pdf_b64, "advisory": ADVISORY, "format": "pdf"}
