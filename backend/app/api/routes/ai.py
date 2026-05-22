"""AI routes — delegates to /query/chat for backward compatibility."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.api.routes.query import ChatRequest, QueryTier, query_chat
from app.db.session import get_db

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/chat")
async def ai_chat(
    body: ChatRequest,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if body.tier is None:
        body.tier = QueryTier.CASE_FACT
    return await query_chat(body, ctx, db)
