"""Morning briefing endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.services.briefing import generate_morning_briefing

router = APIRouter(tags=["briefing"])


@router.get("/briefing/morning")
async def briefing_morning(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not ctx.station_id:
        raise HTTPException(400, "No station context")
    assistant = ctx.assistant_name or "ASSISTANT"
    return await generate_morning_briefing(db, ctx.station_id, assistant)
