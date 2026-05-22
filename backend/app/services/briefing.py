"""Morning briefing generator."""

from __future__ import annotations

from datetime import date

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import Alert, Case, CourtDate, Task, Warrant
from app.services.llm_router import complete_chat

ADVISORY = "Advisory only — IO/SHO is legally responsible for all decisions."


async def generate_morning_briefing(
    db: AsyncSession,
    station_id,
    assistant_name: str,
) -> dict:
    today = date.today()
    cases_open = await db.scalar(
        select(func.count()).select_from(Case).where(Case.station_id == station_id, Case.status != "closed")
    )
    tasks_due = await db.scalar(
        select(func.count()).select_from(Task).where(Task.station_id == station_id, Task.due_date <= today, Task.status == "open")
    )
    alerts_unread = await db.scalar(
        select(func.count()).select_from(Alert).where(Alert.station_id == station_id, Alert.is_read.is_(False))
    )
    court_today = await db.scalar(
        select(func.count()).select_from(CourtDate).where(CourtDate.station_id == station_id, CourtDate.hearing_date == today)
    )
    warrants_pending = await db.scalar(
        select(func.count()).select_from(Warrant).where(Warrant.station_id == station_id, Warrant.status == "pending")
    )

    stats = {
        "open_cases": cases_open or 0,
        "tasks_due": tasks_due or 0,
        "unread_alerts": alerts_unread or 0,
        "court_hearings_today": court_today or 0,
        "pending_warrants": warrants_pending or 0,
    }

    prompt = (
        f"Generate a concise morning briefing for an AP Police station officer. "
        f"Assistant name: {assistant_name}. Stats: {stats}. "
        f"Use Telugu-English mix if helpful. Max 200 words. No person risk scores."
    )
    llm = await complete_chat(prompt, system="You are a police operations briefing assistant.")

    return {
        "date": today.isoformat(),
        "assistant_display": assistant_name,
        "stats": stats,
        "narrative": llm.text,
        "llm_provider": llm.provider,
        "degraded": llm.degraded,
        "advisory": ADVISORY,
    }
