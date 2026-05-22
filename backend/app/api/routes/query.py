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
    tier1_empty = False
    if body.tier == QueryTier.CASE_FACT:
        if ctx.station_id:
            rag = await search_station_docs(db, ctx.station_id, body.message)
            chunks = rag.get("chunks") or []
            hits = rag.get("vector_hits") or []
            if not chunks and not hits:
                tier1_empty = True
                context_parts.append("Station docs: none — inform user documents are empty.")
            else:
                context_parts.append(f"Station docs: {chunks[:3]}")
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
    if tier1_empty and body.tier == QueryTier.CASE_FACT:
        answer = (
            f"{assistant}: I could not find this in your station documents. "
            "Upload FIR/scanned files via Documents, wait for OCR to complete, then ask again. "
            "For law sections use Tier 2; for protocols use Tier 3."
        )
        llm_provider = "tier1_guard"
        degraded = False
    else:
        llm = await complete_chat(body.message, system=system)
        answer = llm.text
        llm_provider = llm.provider
        degraded = llm.degraded

    return {
        "tier": body.tier.value,
        "answer": answer,
        "provider": llm_provider,
        "degraded": degraded,
        "assistant_display": assistant,
        "advisory": ADVISORY,
        "context_used": bool(context_parts) and not tier1_empty,
        "tier1_no_docs": tier1_empty,
    }


@router.post("/voice")
async def query_voice(
    file: UploadFile = File(...),
    ctx: CurrentUserCtx = Depends(get_current_user),
) -> dict:
    """Voice query — enqueues whisper worker; poll GET /query/voice/{job_id}."""
    import uuid as uuid_mod

    from app.services.redis_queue import enqueue_voice

    job_id = str(uuid_mod.uuid4())
    data = await file.read()
    path = f"voice/{ctx.id}/{job_id}.webm"
    await enqueue_voice(job_id, path, ctx.badge_number)
    return {
        "job_id": job_id,
        "status": "queued",
        "transcript": None,
        "poll_url": f"/api/v1/query/voice/{job_id}",
        "advisory": ADVISORY,
        "bytes_received": len(data),
    }


@router.get("/voice/{job_id}")
async def query_voice_status(
    job_id: str,
    ctx: CurrentUserCtx = Depends(get_current_user),
) -> dict:
    _ = ctx
    from app.services.redis_queue import get_voice_result

    result = await get_voice_result(job_id)
    if result is None:
        return {
            "job_id": job_id,
            "status": "pending",
            "transcript": None,
            "advisory": ADVISORY,
        }
    return {**result, "advisory": ADVISORY}


@router.post("/fir/parse")
async def parse_fir(
    body: dict,
    ctx: CurrentUserCtx = Depends(get_current_user),
) -> dict:
    _ = ctx
    text = str(body.get("text") or "")
    return parse_fir_text(text)
