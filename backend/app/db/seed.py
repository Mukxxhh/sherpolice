"""Database seed helpers."""

from __future__ import annotations

import json
from datetime import date
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rbac import RANKS
from app.core.security import hash_password
from app.db.data.law_sections_extended import LAW_SECTIONS_EXTENDED
from app.models.tables import (
    Commissionerate,
    District,
    LawSection,
    Playbook,
    Range,
    Station,
    User,
)

_DATA_DIR = Path(__file__).resolve().parent / "data"
_PLAYBOOK_DIRS = (
    _DATA_DIR / "playbooks",
    Path(__file__).resolve().parents[3] / "playbooks",
)

# NTR district stations (partial real names — complete from appolice.gov.in)
NTR_STATIONS = [
    ("1 Town", "NTR_1TOWN"),
    ("2 Town", "NTR_2TOWN"),
    ("3 Town", "NTR_3TOWN"),
    ("4 Town", "NTR_4TOWN"),
    ("5 Town", "NTR_5TOWN"),
    ("Labbipet", "NTR_LABBI"),
    ("Patamata", "NTR_PATAM"),
    ("Suryarao Peta", "NTR_SURYA"),
    ("Bandar Road", "NTR_BANDR"),
    ("Krishnalanka", "NTR_KRISH"),
    ("Gunadala", "NTR_GUNAD"),
    ("Bhavanipuram", "NTR_BHAVN"),
    ("Gandhinagar", "NTR_GANDH"),
    ("Governorpet", "NTR_GOV"),
    ("Machavaram", "NTR_MACH"),
    ("Kothapeta", "NTR_KOTHA"),
    ("Vijayawada Rural", "NTR_RURAL"),
    ("Auto Nagar", "NTR_AUTO"),
]


def load_stations_manifest() -> dict:
    path = _DATA_DIR / "ap_stations_manifest.json"
    return json.loads(path.read_text(encoding="utf-8"))


async def seed_laws(session: AsyncSession) -> int:
    n = await session.scalar(select(func.count()).select_from(LawSection))
    if n:
        return 0
    added = 0
    for law_type, num, name, desc, sev, bns_eq, ipc_eq in LAW_SECTIONS_EXTENDED:
        is_active = not (law_type == "IT_ACT" and num == "66A")
        session.add(
            LawSection(
                law_type=law_type,
                section_number=num,
                section_name=name,
                description=desc,
                severity_score=sev,
                bns_equivalent=bns_eq,
                ipc_equivalent=ipc_eq,
                applicable_from=date(2024, 7, 1) if law_type == "BNS" else None,
                is_active=is_active,
            )
        )
        added += 1
    await session.flush()
    return added


async def seed_playbooks(session: AsyncSession) -> int:
    paths: list[Path] = []
    seen: set[str] = set()
    for directory in _PLAYBOOK_DIRS:
        if not directory.is_dir():
            continue
        for path in sorted(directory.glob("*.json")):
            if path.name in seen:
                continue
            seen.add(path.name)
            paths.append(path)
    if not paths:
        return 0
    added = 0
    for path in paths:
        raw = json.loads(path.read_text(encoding="utf-8"))
        code = raw.get("code") or path.stem.upper()
        existing = await session.scalar(select(Playbook.id).where(Playbook.code == code))
        if existing:
            continue
        session.add(
            Playbook(
                code=code,
                title=raw.get("title", code),
                applicable_sections=raw.get("applicable_sections"),
                steps=raw.get("steps", []),
                law_references=raw.get("law_references"),
                version=raw.get("version", "1.0"),
                is_active=True,
            )
        )
        added += 1
    await session.flush()
    return added


async def bootstrap_org_and_user(
    session: AsyncSession,
    *,
    badge: str,
    password: str,
    full_name: str,
) -> dict:
    """Create commissionerate, district, NTR stations, and INSPECTOR user."""
    from app.db.rls import set_rls_bypass

    await set_rls_bypass(session)

    existing = await session.scalar(select(func.count()).select_from(User))
    if existing:
        user = (
            await session.execute(select(User).where(User.badge_number == badge))
        ).scalar_one_or_none()
        manifest = load_stations_manifest()
        await seed_laws(session)
        await seed_playbooks(session)
        await session.commit()
        return {
            "status": "already_seeded",
            "badge": user.badge_number if user else badge,
            "stations_manifest": manifest.get("target_total_stations"),
        }

    comm = Commissionerate(
        name="NTR Police Commissionerate",
        code="NTR_COMM",
        headquarters="Vijayawada",
    )
    session.add(comm)
    await session.flush()

    rng = Range(name="Krishna Range", code="KR_RNG", commissionerate_id=comm.id)
    session.add(rng)
    await session.flush()

    dist = District(name="NTR", code="NTR", range_id=rng.id, headquarters="Vijayawada")
    session.add(dist)
    await session.flush()

    stations: list[Station] = []
    for name, code in NTR_STATIONS:
        st = Station(
            name=f"{name} Police Station",
            code=code,
            district_id=dist.id,
            commissionerate_id=comm.id,
        )
        session.add(st)
        stations.append(st)
    await session.flush()

    primary = stations[0]
    inspector = User(
        badge_number=badge,
        full_name=full_name,
        rank="INSPECTOR",
        rank_level=RANKS["INSPECTOR"].level,
        station_id=primary.id,
        hashed_password=hash_password(password),
        preferred_language="te",
        force_password_change=True,
        mfa_enabled=False,
    )
    session.add(inspector)
    await session.flush()

    laws_added = await seed_laws(session)
    playbooks_added = await seed_playbooks(session)
    manifest = load_stations_manifest()
    await session.commit()

    return {
        "status": "ok",
        "station_count": len(stations),
        "primary_station": primary.code,
        "badge": badge,
        "password_set": True,
        "law_sections_seeded": laws_added,
        "playbooks_seeded": playbooks_added,
        "stations_manifest_target": manifest.get("target_total_stations"),
        "stations_manifest_districts": len(manifest.get("districts", [])),
    }
