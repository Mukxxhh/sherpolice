"""Map & jurisdiction endpoints — rank-scoped."""

from __future__ import annotations

import os
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.api.routes.stubs import map_scope_for_rank
from app.db.session import get_db
from app.models.tables import AccidentBlackspot, Beat, Bolo, Case, CctvCamera, District, Station
from app.services.crime_predictor import predict_hotspots

router = APIRouter(tags=["map"])
ADVISORY = "Advisory only — IO/SHO is legally responsible for all decisions."


def _scope_filter_cases(q, ctx: CurrentUserCtx):
    if ctx.rank_level < 8 and ctx.station_id:
        return q.where(Case.station_id == ctx.station_id)
    return q


def _feature_point(lat: float, lng: float, props: dict) -> dict:
    return {
        "type": "Feature",
        "properties": props,
        "geometry": {"type": "Point", "coordinates": [lng, lat]},
    }


@router.get("/stations/{station_id}/jurisdiction")
async def station_jurisdiction(
    station_id: UUID,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if ctx.rank_level < 8 and ctx.station_id and ctx.station_id != station_id:
        raise HTTPException(403, "Map locked to your station (rank < 8)")
    res = await db.execute(select(Station).where(Station.id == station_id))
    st = res.scalar_one_or_none()
    if st is None:
        raise HTTPException(404, "Station not found")
    geo = st.jurisdiction_geojson or {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [float(st.longitude or 80.6), float(st.latitude or 16.5)]},
        "properties": {"name": st.name, "code": st.code},
    }
    return {"station_id": str(st.id), "geojson": geo, "scope": map_scope_for_rank(ctx.rank_level)}


@router.get("/map/districts")
async def map_districts(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    res = await db.execute(select(District).where(District.is_active.is_(True)).limit(100))
    features = []
    for d in res.scalars().all():
        features.append(
            {
                "type": "Feature",
                "properties": {"id": str(d.id), "name": d.name, "code": d.code},
                "geometry": {"type": "Point", "coordinates": [80.6, 16.5]},
            }
        )
    return {"type": "FeatureCollection", "features": features, "scope": map_scope_for_rank(ctx.rank_level)}


@router.get("/map/beats")
async def map_beats(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not ctx.station_id:
        return {"type": "FeatureCollection", "features": []}
    res = await db.execute(select(Beat).where(Beat.station_id == ctx.station_id, Beat.is_active.is_(True)))
    features = []
    for b in res.scalars().all():
        geom = b.beat_geojson or {"type": "Point", "coordinates": [80.6, 16.5]}
        features.append({"type": "Feature", "properties": {"beat_number": b.beat_number, "name": b.name}, "geometry": geom})
    return {"type": "FeatureCollection", "features": features}


@router.get("/map/heatmap")
async def map_heatmap(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    from app.api.routes.stubs import fir_pins, map_scope_for_rank

    pins_data = await fir_pins(ctx=ctx, db=db)
    prediction = predict_hotspots(pins_data.get("pins", []))
    q = select(Case).where(Case.is_deleted.is_(False), Case.latitude.isnot(None), Case.longitude.isnot(None))
    q = _scope_filter_cases(q, ctx)
    cases = (await db.execute(q.limit(300))).scalars().all()
    features = [
        _feature_point(
            float(c.latitude),
            float(c.longitude),
            {
                "case_id": str(c.id),
                "weight": min(c.priority_score / 100.0, 1.0),
                "label": c.fir_number or c.title[:40],
            },
        )
        for c in cases
    ]
    return {
        "type": "FeatureCollection",
        "scope": pins_data.get("scope") or map_scope_for_rank(ctx.rank_level),
        "features": features,
        "hotspots": prediction["hotspots"],
        "advisory": prediction["advisory"],
        "mapbox_token_configured": bool(os.getenv("NEXT_PUBLIC_MAPBOX_TOKEN", "")),
    }


@router.get("/map/layers/cctv")
async def map_cctv(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    q = select(CctvCamera).where(CctvCamera.is_active.is_(True))
    if ctx.station_id and ctx.rank_level < 8:
        q = q.where(CctvCamera.station_id == ctx.station_id)
    rows = (await db.execute(q.limit(500))).scalars().all()
    features = [
        _feature_point(
            float(r.latitude or 16.5),
            float(r.longitude or 80.6),
            {"camera_id": r.camera_id, "location": r.location_name, "status": r.status},
        )
        for r in rows
    ]
    return {"type": "FeatureCollection", "layer": "cctv", "features": features, "advisory": ADVISORY}


@router.get("/map/layers/blackspots")
async def map_blackspots(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    q = select(AccidentBlackspot).where(AccidentBlackspot.is_active.is_(True))
    if ctx.station_id and ctx.rank_level < 8:
        q = q.where(AccidentBlackspot.station_id == ctx.station_id)
    rows = (await db.execute(q.limit(200))).scalars().all()
    features = [
        _feature_point(
            float(r.latitude),
            float(r.longitude),
            {"location": r.location_name, "accident_count": r.accident_count, "severity": r.severity},
        )
        for r in rows
    ]
    return {"type": "FeatureCollection", "layer": "blackspots", "features": features, "advisory": ADVISORY}


@router.get("/map/layers/patrol")
async def map_patrol(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not ctx.station_id:
        return {"type": "FeatureCollection", "layer": "patrol", "features": [], "advisory": ADVISORY}
    res = await db.execute(select(Station).where(Station.id == ctx.station_id))
    st = res.scalar_one_or_none()
    features = []
    if st and st.latitude and st.longitude:
        features.append(
            _feature_point(
                float(st.latitude),
                float(st.longitude),
                {
                    "patrol_status": "scheduled",
                    "last_patrol_log_date": st.last_patrol_log_date.isoformat() if st.last_patrol_log_date else None,
                },
            )
        )
    return {"type": "FeatureCollection", "layer": "patrol", "features": features, "advisory": ADVISORY}


@router.get("/map/layers/missing-persons")
async def map_missing_persons(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    q = select(Bolo).where(Bolo.status == "active", Bolo.alert_level.in_(["high", "critical"]))
    if ctx.station_id and ctx.rank_level < 8:
        q = q.where(Bolo.station_id == ctx.station_id)
    rows = (await db.execute(q.limit(100))).scalars().all()
    features = []
    for b in rows:
        features.append(
            {
                "type": "Feature",
                "properties": {"subject": b.subject_name, "description": b.description[:120], "bolo_id": str(b.id)},
                "geometry": {"type": "Point", "coordinates": [80.65, 16.51]},
            }
        )
    return {"type": "FeatureCollection", "layer": "missing_persons", "features": features, "advisory": ADVISORY}
