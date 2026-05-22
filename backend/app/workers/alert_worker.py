"""Background alert worker — court, bail, warrants, remand checks."""

from __future__ import annotations

import asyncio
import logging
import os
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.tables import Alert, BailCondition, Case, CourtDate, Warrant

logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
log = logging.getLogger("sher.alert_worker")

ADVISORY = "Auto-generated alert — verify on ground."


async def _check_court_dates(session) -> int:
    today = date.today()
    horizon = today + timedelta(days=2)
    res = await session.execute(
        select(CourtDate).where(
            CourtDate.hearing_date >= today,
            CourtDate.hearing_date <= horizon,
            CourtDate.status == "upcoming",
        )
    )
    created = 0
    for cd in res.scalars().all():
        exists = await session.execute(
            select(Alert).where(
                Alert.case_id == cd.case_id,
                Alert.alert_type == "court_date",
                Alert.created_at >= datetime.now(timezone.utc) - timedelta(hours=24),
            )
        )
        if exists.scalar_one_or_none():
            continue
        session.add(
            Alert(
                station_id=cd.station_id,
                alert_type="court_date",
                severity="high",
                title=f"Court hearing {cd.hearing_date}",
                message=f"{cd.court_name or 'Court'} — {cd.purpose or 'hearing'}",
                case_id=cd.case_id,
                auto_created=True,
            )
        )
        created += 1
    return created


async def _check_bail_reviews(session) -> int:
    today = date.today()
    res = await session.execute(
        select(BailCondition).where(
            BailCondition.review_date.isnot(None),
            BailCondition.review_date <= today + timedelta(days=3),
            BailCondition.status == "active",
        )
    )
    created = 0
    for b in res.scalars().all():
        session.add(
            Alert(
                station_id=b.station_id,
                alert_type="bail_review",
                severity="medium",
                title="Bail review due",
                message=f"Review bail for {b.accused_name or 'accused'} by {b.review_date}",
                case_id=b.case_id,
                auto_created=True,
            )
        )
        created += 1
    return created


async def _check_warrants(session) -> int:
    today = date.today()
    res = await session.execute(
        select(Warrant).where(
            Warrant.status == "pending",
            Warrant.execution_deadline.isnot(None),
            Warrant.execution_deadline <= today + timedelta(days=2),
        )
    )
    created = 0
    for w in res.scalars().all():
        session.add(
            Alert(
                station_id=w.station_id,
                alert_type="warrant_deadline",
                severity="high",
                title="Warrant execution deadline",
                message=f"Warrant {w.warrant_number or w.id} due {w.execution_deadline}",
                case_id=w.case_id,
                auto_created=True,
            )
        )
        created += 1
    return created


async def _check_remand(session) -> int:
    today = date.today()
    res = await session.execute(
        select(Case).where(
            Case.charge_sheet_deadline.isnot(None),
            Case.charge_sheet_deadline <= today + timedelta(days=7),
            Case.charge_sheet_status != "filed",
            Case.is_deleted.is_(False),
        )
    )
    created = 0
    for c in res.scalars().all():
        session.add(
            Alert(
                station_id=c.station_id,
                alert_type="remand_charge_sheet",
                severity="critical" if c.is_pocso else "high",
                title="Charge sheet deadline approaching",
                message=f"Case {c.fir_number or c.title} — deadline {c.charge_sheet_deadline}",
                case_id=c.id,
                auto_created=True,
            )
        )
        created += 1
    return created


async def _morning_briefing_cron(session) -> int:
    """Daily morning briefing alert per station (06:00–06:59 local server time)."""
    now = datetime.now(timezone.utc)
    if now.hour != 6:
        return 0
    from app.models.tables import Station, User
    from app.services.briefing import generate_morning_briefing

    created = 0
    stations = (await session.execute(select(Station).where(Station.is_active.is_(True)).limit(50))).scalars().all()
    for st in stations:
        exists = await session.execute(
            select(Alert).where(
                Alert.station_id == st.id,
                Alert.alert_type == "morning_briefing",
                Alert.created_at >= datetime(now.year, now.month, now.day, tzinfo=timezone.utc),
            )
        )
        if exists.scalar_one_or_none():
            continue
        officer = (
            await session.execute(
                select(User).where(User.station_id == st.id, User.is_active.is_(True)).limit(1)
            )
        ).scalar_one_or_none()
        assistant = (officer.assistant_name if officer and officer.assistant_name else "ASSISTANT")
        briefing = await generate_morning_briefing(session, st.id, assistant)
        session.add(
            Alert(
                station_id=st.id,
                alert_type="morning_briefing",
                severity="medium",
                title=f"Morning briefing — {briefing['date']}",
                message=briefing["narrative"][:500],
                auto_created=True,
            )
        )
        created += 1
    return created


async def tick() -> None:
    async with SessionLocal() as session:
        from app.db.rls import set_rls_bypass

        await set_rls_bypass(session)
        n1 = await _check_court_dates(session)
        n2 = await _check_bail_reviews(session)
        n3 = await _check_warrants(session)
        n4 = await _check_remand(session)
        n5 = await _morning_briefing_cron(session)
        await session.commit()
        log.info("alerts created court=%s bail=%s warrant=%s remand=%s briefing=%s", n1, n2, n3, n4, n5)


async def run() -> None:
    interval = int(os.environ.get("ALERT_WORKER_INTERVAL_SEC", "60"))
    log.info("SHER alert-worker started (interval=%ss)", interval)
    while True:
        try:
            await tick()
        except Exception as exc:
            log.exception("alert tick failed: %s", exc)
        await asyncio.sleep(interval)


def main() -> None:
    asyncio.run(run())


if __name__ == "__main__":
    main()
