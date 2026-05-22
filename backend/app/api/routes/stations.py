"""Stations listing (minimal)."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import District, Station

router = APIRouter(prefix="/stations", tags=["stations"])


@router.get("/ap/public")
async def list_ap_stations_public(db: AsyncSession = Depends(get_db)) -> dict:
    """Station list for login UI (codes/names only — no auth)."""
    res = await db.execute(
        select(Station, District.name)
        .join(District, District.id == Station.district_id)
        .where(Station.is_active.is_(True))
        .order_by(District.name, Station.name)
        .limit(500)
    )
    items = [
        {
            "id": str(st.id),
            "code": st.code,
            "name": st.name,
            "district": dname,
        }
        for st, dname in res.all()
    ]
    return {"count": len(items), "items": items}


@router.get("/ap")
async def list_ap_stations(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    _ = ctx
    res = await db.execute(
        select(Station, District.name)
        .join(District, District.id == Station.district_id)
        .where(Station.is_active.is_(True))
        .order_by(District.name, Station.name)
    )
    items = []
    for st, dname in res.all():
        items.append(
            {
                "id": str(st.id),
                "code": st.code,
                "name": st.name,
                "district": dname,
                "latitude": float(st.latitude) if st.latitude is not None else None,
                "longitude": float(st.longitude) if st.longitude is not None else None,
            }
        )
    return {"count": len(items), "items": items}
