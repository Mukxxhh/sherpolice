"""Offline sync batch — idempotent mutation processing with GD/case handlers."""

from __future__ import annotations

import hashlib
import json
import logging
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.core.rate_limit import limiter
from app.db.session import get_db
from app.models.tables import Case, GdEntry, SyncIdempotency
from app.schemas.gd import GdCreate

router = APIRouter(prefix="/sync", tags=["sync"])
log = logging.getLogger(__name__)

ADVISORY = "Sync processed — verify critical entries on server."


class Mutation(BaseModel):
    id: str
    path: str
    method: str
    body: str = "{}"


class SyncBatchRequest(BaseModel):
    mutations: list[Mutation] = Field(default_factory=list)


async def _idem_seen(db: AsyncSession, ctx: CurrentUserCtx, m: Mutation) -> bool:
    key = hashlib.sha256(f"{ctx.id}:{m.id}:{m.path}:{m.method}".encode()).hexdigest()[:32]
    existing = await db.execute(select(SyncIdempotency).where(SyncIdempotency.id == key))
    if existing.scalar_one_or_none():
        return True
    db.add(
        SyncIdempotency(
            id=key,
            officer_id=ctx.id,
            mutation_id=m.id,
            path=m.path,
        )
    )
    return False


async def _apply_mutation(
    db: AsyncSession,
    ctx: CurrentUserCtx,
    m: Mutation,
    payload: dict,
) -> dict:
    path = m.path.rstrip("/")
    method = m.method.upper()

    if path.endswith("/gd") and method == "POST":
        if not ctx.station_id:
            return {"status": "error", "detail": "no station"}
        body = GdCreate(**payload)
        year = datetime.now().year
        count = len((await db.execute(select(GdEntry).where(GdEntry.station_id == ctx.station_id))).scalars().all())
        entry = GdEntry(
            id=uuid.uuid4(),
            station_id=ctx.station_id,
            gd_number=f"GD/{count + 1:03d}/{year}",
            entry_type=body.entry_type,
            summary=body.summary,
            entered_by_id=ctx.id,
            case_id=body.case_id,
        )
        db.add(entry)
        await db.flush()
        return {"status": "created", "gd_id": str(entry.id), "gd_number": entry.gd_number}

    if "/cases/" in path and method in ("PATCH", "PUT"):
        case_id = path.split("/cases/")[-1].split("/")[0]
        try:
            cid = uuid.UUID(case_id)
        except ValueError:
            return {"status": "error", "detail": "invalid case_id"}
        res = await db.execute(select(Case).where(Case.id == cid, Case.is_deleted.is_(False)))
        case = res.scalar_one_or_none()
        if case is None:
            return {"status": "error", "detail": "case not found"}
        if payload.get("status"):
            case.status = str(payload["status"])
        if payload.get("title"):
            case.title = str(payload["title"])
        await db.flush()
        return {"status": "updated", "case_id": str(case.id)}

    return {"status": "accepted", "path": m.path, "echo": bool(payload)}


@router.post("/batch")
@limiter.limit("20/minute")
async def sync_batch(
    request: Request,
    body: SyncBatchRequest,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    results = []
    for m in body.mutations:
        if await _idem_seen(db, ctx, m):
            results.append({"id": m.id, "status": "duplicate_skipped"})
            continue
        try:
            payload = json.loads(m.body) if m.body else {}
        except json.JSONDecodeError:
            payload = {}
        log.info("sync mutation %s %s by %s", m.method, m.path, ctx.badge_number)
        try:
            outcome = await _apply_mutation(db, ctx, m, payload)
            results.append({"id": m.id, **outcome})
        except Exception as exc:
            results.append({"id": m.id, "status": "error", "detail": str(exc)})
    await db.commit()
    return {
        "status": "ok",
        "processed": len(results),
        "results": results,
        "advisory": ADVISORY,
        "officer": ctx.badge_number,
    }
