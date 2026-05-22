"""Tier 3 playbook engine — JSON playbooks from DB."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import Playbook

ADVISORY = "Advisory only — follow on-ground SOP and SHO orders."


async def find_playbooks(db: AsyncSession, query: str, limit: int = 3) -> dict:
    stmt = select(Playbook).where(Playbook.is_active.is_(True))
    if query.strip():
        like = f"%{query.strip()}%"
        stmt = stmt.where(Playbook.title.ilike(like) | Playbook.code.ilike(like))
    rows = (await db.execute(stmt.limit(limit))).scalars().all()
    return {
        "tier": 3,
        "count": len(rows),
        "playbooks": [
            {
                "code": p.code,
                "title": p.title,
                "steps": p.steps,
                "law_references": p.law_references,
            }
            for p in rows
        ],
        "advisory": ADVISORY,
    }
