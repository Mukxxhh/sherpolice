"""Placeholder endpoints for modules not yet implemented."""

from __future__ import annotations

import os

from fastapi import APIRouter, Depends
from sqlalchemy import select

from app.api.deps import CurrentUserCtx, get_current_user
from app.core.rbac import RANKS, normalize_rank
from app.db.session import get_db
from app.models.tables import Case, Station
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(tags=["stubs"])

ADVISORY = "Advisory only — IO/SHO is legally responsible for all decisions."


def _stub(name: str) -> dict:
    return {"module": name, "status": "stub", "detail": "Not implemented in this build iteration."}


def map_scope_for_rank(rank_level: int) -> str:
    if rank_level >= 14:
        return "STATE"
    if rank_level >= 11:
        return "DISTRICT"
    if rank_level >= 8:
        return "CIRCLE"
    return "STATION"


@router.get("/intelligence/heatmap")
async def heatmap(ctx: CurrentUserCtx = Depends(get_current_user)) -> dict:
    _ = ctx
    return {**_stub("intelligence"), "type": "FeatureCollection", "features": []}


@router.get("/map/fir-pins")
async def fir_pins(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """FIR map pins scoped by JWT rank_level (STATION/CIRCLE/DISTRICT/STATE)."""
    scope = map_scope_for_rank(ctx.rank_level)
    rank_info = RANKS.get(normalize_rank(ctx.user.rank))
    q = select(Case, Station).join(Station, Station.id == Case.station_id, isouter=True)

    if scope == "STATION" and ctx.station_id:
        q = q.where(Case.station_id == ctx.station_id)
    elif scope == "CIRCLE" and ctx.station_id:
        # DSP/ASP/ACP: see all stations in the same district as their own station
        # Uses station's district_id — approximates circle scope until circle table exists
        from sqlalchemy import select as sa_select
        sub = sa_select(Station.id).where(
            Station.district_id == sa_select(Station.district_id).where(
                Station.id == ctx.station_id
            ).scalar_subquery()
        ).scalar_subquery()
        q = q.where(Case.station_id.in_(sub))
    elif scope == "DISTRICT" and ctx.district_ids:
        q = q.where(Station.district_id.in_(ctx.district_ids))
    # STATE: no extra filter (RLS still applies)

    res = await db.execute(q.limit(200))
    pins = []
    for case, station in res.all():
        lat = float(station.latitude) if station and station.latitude is not None else 16.5
        lng = float(station.longitude) if station and station.longitude is not None else 80.6
        pins.append(
            {
                "id": str(case.id),
                "lat": lat,
                "lng": lng,
                "label": case.fir_number or case.title[:80],
            }
        )

    return {
        "scope": scope,
        "rank_level": ctx.rank_level,
        "rank_scope": rank_info.scope if rank_info else "UNKNOWN",
        "station_id": str(ctx.station_id) if ctx.station_id else None,
        "pins": pins,
        "map_engine": "MapLibre GL JS",
        "map_style_configured": bool(os.getenv("NEXT_PUBLIC_MAP_STYLE", "")),
        "advisory": ADVISORY,
        "detail": "Real FIR pins scoped to your jurisdiction. MapLibre GL renders on frontend.",
    }


