"""AI query routes — tier routing."""

from __future__ import annotations

from enum import Enum

from fastapi import APIRouter, Depends, File, Request, UploadFile
from pydantic import BaseModel, Field

from app.api.deps import CurrentUserCtx, get_current_user
from app.core.rate_limit import ai_rate_limit, limiter
from app.db.session import get_db
from app.services.fir_parser import parse_fir_text
from app.services.legal_engine import lookup_sections
from app.services.llm_router import complete_chat
from app.services.playbook_engine import find_playbooks
from app.services.rag_tier1 import search_station_docs
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(prefix="/query", tags=["query"])

ADVISORY = "Advisory only — IO/SHO is legally responsible for all decisions."


class QueryTier(str, Enum):
    CASE_FACT = "CASE_FACT"
    SECTION_LOOKUP = "SECTION_LOOKUP"
    PROTOCOL_CHECKLIST = "PROTOCOL_CHECKLIST"


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    tier: QueryTier = QueryTier.CASE_FACT
    case_id: str | None = None
    incident_date: str | None = None


@router.post("/chat")
@limiter.limit(ai_rate_limit)
async def query_chat(
    request: Request,
    body: ChatRequest,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    assistant = ctx.assistant_name or "ASSISTANT"
    context_parts: list[str] = []

    if body.tier == QueryTier.CASE_FACT:
        if ctx.station_id:
            rag = await search_station_docs(db, ctx.station_id, body.message)
            context_parts.append(f"Station docs: {rag['chunks'][:3]}")
    elif body.tier == QueryTier.SECTION_LOOKUP:
        legal = await lookup_sections(db, body.message, body.incident_date)
        context_parts.append(f"Law sections: {legal['sections'][:5]}")
    elif body.tier == QueryTier.PROTOCOL_CHECKLIST:
        pb = await find_playbooks(db, body.message)
        context_parts.append(f"Playbooks: {pb['playbooks']}")

    system = (
        f"You are {assistant}, SHER advisory AI for Andhra Pradesh Police. "
        f"Never invent IPC/BNS sections. Three-tier advisory only. "
        f"Context: {context_parts}"
    )
    llm = await complete_chat(body.message, system=system)
    return {
        "tier": body.tier.value,
        "answer": llm.text,
        "provider": llm.provider,
        "degraded": llm.degraded,
        "assistant_display": assistant,
        "advisory": ADVISORY,
        "context_used": bool(context_parts),
    }


@router.post("/voice")
async def query_voice(
    file: UploadFile = File(...),
    ctx: CurrentUserCtx = Depends(get_current_user),
) -> dict:
    """Voice query — enqueues whisper worker; returns transcript stub if worker offline."""
    import uuid as uuid_mod

    from app.services.redis_queue import enqueue_voice

    job_id = str(uuid_mod.uuid4())
    data = await file.read()
    # Store minimal path reference for worker
    path = f"voice/{ctx.id}/{job_id}.webm"
    await enqueue_voice(job_id, path, ctx.badge_number)
    return {
        "job_id": job_id,
        "status": "queued",
        "transcript": "[Voice processing queued — check chat for result]",
        "advisory": ADVISORY,
        "bytes_received": len(data),
    }


@router.post("/fir/parse")
async def parse_fir(
    body: dict,
    ctx: CurrentUserCtx = Depends(get_current_user),
) -> dict:
    _ = ctx
    text = str(body.get("text") or "")
    return parse_fir_text(text)
