"""Tier 2 legal engine — law_sections seed (no invented IPC)."""

from __future__ import annotations

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import LawSection
from app.services.law_utils import law_applicable_for_incident

ADVISORY = "Advisory only — verify against official Bare Act / Gazette."


async def lookup_sections(
    db: AsyncSession,
    query: str,
    incident_date: str | None = None,
    limit: int = 10,
) -> dict:
    statute = None
    if incident_date:
        from datetime import date

        statute = law_applicable_for_incident(date.fromisoformat(incident_date))

    stmt = select(LawSection).where(LawSection.is_active.is_(True))
    if statute:
        stmt = stmt.where(LawSection.law_type == statute)
    if query.strip():
        like = f"%{query.strip()}%"
        stmt = stmt.where(
            or_(
                LawSection.section_number.ilike(like),
                LawSection.section_name.ilike(like),
                LawSection.description.ilike(like),
            )
        )
    rows = (await db.execute(stmt.limit(limit))).scalars().all()
    return {
        "tier": 2,
        "offence_statute": statute,
        "count": len(rows),
        "sections": [
            {
                "law_type": r.law_type,
                "section_number": r.section_number,
                "section_name": r.section_name,
                "description": r.description[:500],
                "severity_score": r.severity_score,
            }
            for r in rows
        ],
        "advisory": ADVISORY,
    }
