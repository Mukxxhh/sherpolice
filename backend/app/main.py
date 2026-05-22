"""FastAPI application entry."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, Request, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.api.routes import (
    ai,
    alerts,
    auth,
    bail,
    bolo,
    briefing,
    cases,
    court_dates,
    custody,
    documents,
    gd,
    law_reference,
    map_routes,
    module_crud,
    modules,
    persons,
    query,
    settings as settings_routes,
    statistics,
    stations,
    stubs,
    sync,
    tasks,
    warrants,
)
from app.websocket.manager import dashboard_ws_handler
from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.middleware.audit import AuditMiddleware
from app.db.base import Base
from app.db.seed import seed_laws, seed_playbooks
from app.db.session import SessionLocal, engine

import app.models  # noqa: F401 — register metadata


@asynccontextmanager
async def lifespan(app: FastAPI):
    if os.getenv("AUTO_CREATE_SCHEMA", "0").lower() in {"1", "true", "yes"}:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with SessionLocal() as session:
            from app.db.rls import set_rls_bypass

            await set_rls_bypass(session)
            await seed_laws(session)
            await seed_playbooks(session)
            await session.commit()
    yield
    await engine.dispose()


app_settings = get_settings()
app = FastAPI(
    title=app_settings.app_name,
    description="SHER — Andhra Pradesh Police Command Intelligence Platform",
    version="0.2.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(AuditMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=app_settings.cors_origin_list or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_v1 = APIRouter(prefix="/api/v1")

api_v1.include_router(auth.router)
api_v1.include_router(ai.router)
api_v1.include_router(cases.router)
api_v1.include_router(tasks.router)
api_v1.include_router(gd.router)
api_v1.include_router(warrants.router)
api_v1.include_router(court_dates.router)
api_v1.include_router(persons.router)
api_v1.include_router(bolo.router)
api_v1.include_router(bail.router)
api_v1.include_router(custody.router)
api_v1.include_router(alerts.router)
api_v1.include_router(settings_routes.router)
api_v1.include_router(statistics.router)
api_v1.include_router(law_reference.router)
api_v1.include_router(stations.router)
api_v1.include_router(stubs.router)
api_v1.include_router(documents.router)
api_v1.include_router(query.router)
api_v1.include_router(briefing.router)
api_v1.include_router(map_routes.router)
api_v1.include_router(modules.router)
api_v1.include_router(module_crud.router)
api_v1.include_router(sync.router)


@api_v1.get("/health")
async def health_v1() -> dict[str, str]:
    return {"status": "ok", "service": "sher-backend", "version": "0.2.0"}


@api_v1.get("/health/degraded")
async def health_degraded() -> dict:
    import httpx

    settings = get_settings()
    groq_ok = bool(settings.groq_api_key)
    ollama_status = "unknown"
    qdrant_status = "unknown"

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(f"{settings.ollama_host.rstrip('/')}/api/tags")
            ollama_status = "ok" if r.status_code == 200 else f"http_{r.status_code}"
    except Exception as exc:
        ollama_status = f"down:{type(exc).__name__}"

    try:
        headers = {}
        if settings.qdrant_api_key:
            headers["api-key"] = settings.qdrant_api_key
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(f"{settings.qdrant_url.rstrip('/')}/collections", headers=headers)
            qdrant_status = "ok" if r.status_code == 200 else f"http_{r.status_code}"
    except Exception as exc:
        qdrant_status = f"down:{type(exc).__name__}"

    degraded = not groq_ok or ollama_status != "ok"
    return {
        "groq": "ok" if groq_ok else "missing_key",
        "ollama": ollama_status,
        "qdrant": qdrant_status,
        "mode": "degraded" if degraded else "full",
        "advisory": "Degraded mode uses rule-based AI fallback.",
    }


@app.websocket("/ws/dashboard/{station_id}")
async def ws_dashboard(websocket: WebSocket, station_id: str) -> None:
    await dashboard_ws_handler(websocket, station_id)


app.include_router(api_v1)


@app.get("/health")
async def health_root() -> dict[str, str]:
    return {"status": "ok", "service": "sher-backend"}
