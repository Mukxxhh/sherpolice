#!/usr/bin/env python3
"""Expand AP station catalog to 281 entries — run after bootstrap: python scripts/seed_stations.py"""

from __future__ import annotations

import asyncio
import sys

sys.path.insert(0, "backend")

from sqlalchemy import func, select

from app.db.data.stations_catalog import DISTRICT_CATALOG, total_station_count
from app.db.rls import set_rls_bypass
from app.db.session import SessionLocal
from app.models.tables import Commissionerate, District, Range, Station


async def seed_all_stations() -> dict:
    async with SessionLocal() as session:
        await set_rls_bypass(session)
        comm = (await session.execute(select(Commissionerate).limit(1))).scalar_one_or_none()
        if comm is None:
            return {"status": "error", "detail": "Run POST /api/v1/auth/bootstrap first"}

        rng = (await session.execute(select(Range).where(Range.commissionerate_id == comm.id).limit(1))).scalar_one_or_none()
        if rng is None:
            rng = Range(name="AP State Range", code="AP_RNG", commissionerate_id=comm.id)
            session.add(rng)
            await session.flush()

        added = 0
        for code, name, stations in DISTRICT_CATALOG:
            dist = (
                await session.execute(select(District).where(District.code == code))
            ).scalar_one_or_none()
            if dist is None:
                dist = District(name=name, code=code, range_id=rng.id, headquarters=name)
                session.add(dist)
                await session.flush()

            for st_name, st_code in stations:
                exists = await session.scalar(select(func.count()).select_from(Station).where(Station.code == st_code))
                if exists:
                    continue
                session.add(
                    Station(
                        name=f"{st_name} Police Station",
                        code=st_code,
                        district_id=dist.id,
                        commissionerate_id=comm.id,
                    )
                )
                added += 1

        total = await session.scalar(select(func.count()).select_from(Station))
        await session.commit()
        return {
            "status": "ok",
            "stations_added": added,
            "total_stations": total,
            "catalog_target": total_station_count(),
        }


def main() -> int:
    result = asyncio.run(seed_all_stations())
    print(result)
    return 0 if result.get("status") == "ok" else 1


if __name__ == "__main__":
    raise SystemExit(main())
