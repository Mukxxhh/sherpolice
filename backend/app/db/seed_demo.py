"""Demo seed — sample cases, map layers for Vijayawada 1 Town."""

from __future__ import annotations

import uuid
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tables import AccidentBlackspot, Case, CctvCamera, Station
from app.services.law_utils import law_applicable_for_incident
from app.services.priority_engine import calculate_priority_score, priority_level_from_score

# Vijayawada 1 Town area coordinates
DEMO_CASES = [
    {
        "title": "Theft at RTC Complex — mobile snatching",
        "fir_number": "DEMO/2026/001",
        "sections": ["379"],
        "lat": Decimal("16.5062"),
        "lng": Decimal("80.6480"),
        "is_pocso": False,
    },
    {
        "title": "Domestic dispute — Bandar Road",
        "fir_number": "DEMO/2026/002",
        "sections": ["498A"],
        "lat": Decimal("16.5120"),
        "lng": Decimal("80.6350"),
        "is_pocso": False,
    },
    {
        "title": "POCSO — minor victim (redacted in UI)",
        "fir_number": "DEMO/2026/003",
        "sections": ["376"],
        "lat": Decimal("16.4985"),
        "lng": Decimal("80.6520"),
        "is_pocso": True,
    },
    {
        "title": "NDPS possession — Patamata check post",
        "fir_number": "DEMO/2026/004",
        "sections": ["20"],
        "lat": Decimal("16.5200"),
        "lng": Decimal("80.6600"),
        "is_pocso": False,
        "is_ndps": True,
    },
    {
        "title": "Cyber fraud — UPI scam",
        "fir_number": "DEMO/2026/005",
        "sections": ["420"],
        "lat": Decimal("16.5040"),
        "lng": Decimal("80.6410"),
        "is_pocso": False,
        "is_cyber": True,
    },
]

CCTV_DEMO = [
    ("CCTV-1T-01", "RTC Complex Junction", "16.5060", "80.6485"),
    ("CCTV-1T-02", "Governorpet Main Road", "16.5080", "80.6450"),
    ("CCTV-1T-03", "Krishnalanka Bridge", "16.4990", "80.6550"),
]

BLACKSPOTS_DEMO = [
    ("NH-16 Bend near 1 Town", "16.5050", "80.6500", 12, "high"),
    ("Market Road crossing", "16.5100", "80.6420", 7, "medium"),
]


async def seed_demo_data(session: AsyncSession, station_code: str = "NTR_1TOWN") -> dict:
    """Idempotent demo cases + map layers for client presentation."""
    st = (await session.execute(select(Station).where(Station.code == station_code))).scalar_one_or_none()
    if st is None:
        return {"status": "skipped", "reason": f"station {station_code} not found"}

    existing = await session.scalar(
        select(func.count()).select_from(Case).where(Case.station_id == st.id, Case.fir_number.like("DEMO/%"))
    )
    cases_added = 0
    if not existing:
        incident = date.today() - timedelta(days=3)
        law = law_applicable_for_incident(incident)
        for spec in DEMO_CASES:
            prio = calculate_priority_score(
                sections_charged=spec["sections"],
                reported_date=date.today(),
                victim_vulnerability_category=None,
                charge_sheet_deadline=None,
                is_uapa=False,
                is_pocso=spec.get("is_pocso", False),
                trafficking_risk_score=None,
                is_sc_st_act=False,
                victim_count=1,
            )
            session.add(
                Case(
                    id=uuid.uuid4(),
                    fir_number=spec["fir_number"],
                    case_number=f"SHER-DEMO-{uuid.uuid4().hex[:6].upper()}",
                    fir_origin_station_id=st.id,
                    station_id=st.id,
                    title=spec["title"],
                    incident_date=incident,
                    reported_date=date.today(),
                    law_applicable=law,
                    sections_charged=spec["sections"],
                    latitude=spec["lat"],
                    longitude=spec["lng"],
                    is_pocso=spec.get("is_pocso", False),
                    is_ndps=spec.get("is_ndps", False),
                    is_cybercrime=spec.get("is_cyber", False),
                    priority_score=prio,
                    priority_level=priority_level_from_score(prio),
                    status="open",
                )
            )
            cases_added += 1

        if st.latitude is None:
            st.latitude = Decimal("16.5062")
            st.longitude = Decimal("80.6480")

    cctv_n = await session.scalar(
        select(func.count()).select_from(CctvCamera).where(CctvCamera.station_id == st.id)
    )
    cctv_added = 0
    if not cctv_n:
        for cam_id, loc, lat, lng in CCTV_DEMO:
            session.add(
                CctvCamera(
                    station_id=st.id,
                    camera_id=cam_id,
                    location_name=loc,
                    latitude=Decimal(lat),
                    longitude=Decimal(lng),
                    status="online",
                    is_active=True,
                )
            )
            cctv_added += 1

    bs_n = await session.scalar(
        select(func.count()).select_from(AccidentBlackspot).where(AccidentBlackspot.station_id == st.id)
    )
    bs_added = 0
    if not bs_n:
        for loc, lat, lng, cnt, sev in BLACKSPOTS_DEMO:
            session.add(
                AccidentBlackspot(
                    station_id=st.id,
                    location_name=loc,
                    latitude=Decimal(lat),
                    longitude=Decimal(lng),
                    accident_count=cnt,
                    severity=sev,
                    is_active=True,
                )
            )
            bs_added += 1

    await session.flush()
    return {
        "status": "ok",
        "station": station_code,
        "cases_added": cases_added,
        "cctv_added": cctv_added,
        "blackspots_added": bs_added,
    }
