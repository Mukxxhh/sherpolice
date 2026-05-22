"""Law reference (Tier 2) — DB-backed search."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import LawSection
from app.services.law_utils import law_applicable_for_incident

router = APIRouter(prefix="/law", tags=["law"])


@router.get("/search")
async def search_law(
    q: str = Query("", max_length=200),
    law: str | None = Query(None, description="Filter by law_type e.g. BNS, IPC"),
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _ = ctx
    stmt = select(LawSection).where(LawSection.is_active.is_(True))
    if law:
        stmt = stmt.where(LawSection.law_type == law.upper())
    if q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                LawSection.section_number.ilike(like),
                LawSection.section_name.ilike(like),
                LawSection.description.ilike(like),
            )
        )
    stmt = stmt.limit(50)
    rows = (await db.execute(stmt)).scalars().all()
    return {
        "count": len(rows),
        "items": [
            {
                "id": str(r.id),
                "law_type": r.law_type,
                "section_number": r.section_number,
                "section_name": r.section_name,
                "severity_score": r.severity_score,
            }
            for r in rows
        ],
        "advisory": "Advisory only — verify against official Bare Act / Gazette.",
    }


@router.get("/applicable")
async def applicable(incident_date: str, ctx: CurrentUserCtx = Depends(get_current_user)) -> dict:
    _ = ctx
    dt = date.fromisoformat(incident_date)
    return {"incident_date": incident_date, "offence_statute": law_applicable_for_incident(dt)}
