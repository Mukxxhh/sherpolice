"""Intelligence module endpoints — Phase 7."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import Case, CasePerson, Person
from app.services.crime_predictor import predict_hotspots

router = APIRouter(prefix="/modules", tags=["modules"])

ADVISORY = "Advisory only — IO/SHO is legally responsible for all decisions."

MODULE_NAMES = [
    "cases",
    "gd",
    "case-diary",
    "warrants",
    "court-calendar",
    "bail-monitor",
    "history-sheets",
    "missing-persons",
    "gang-network",
    "cybercrime",
    "ndps",
    "pocso",
    "evidence-room",
    "forensics",
    "victim-support",
    "witness-protection",
    "anti-corruption",
    "inter-agency",
    "traffic",
    "financial-crime",
    "elections",
    "disaster",
    "personnel",
    "beats",
    "tasks",
    "alerts",
    "law-reference",
    "bolo",
    "training",
    "lockup",
    "inquest",
    "malkhana",
    "mediation",
    "victim-compensation",
    "statistics",
    "daily-report",
    "remand",
    "templates",
]


def _base(module: str, ctx: CurrentUserCtx, extra: dict | None = None) -> dict:
    out = {
        "module": module,
        "status": "active",
        "station_id": str(ctx.station_id) if ctx.station_id else None,
        "rank_level": ctx.rank_level,
        "items": [],
        "advisory": ADVISORY,
    }
    if extra:
        out.update(extra)
    return out


@router.get("")
async def list_modules(ctx: CurrentUserCtx = Depends(get_current_user)) -> dict:
    return {"modules": MODULE_NAMES, "count": len(MODULE_NAMES), "advisory": ADVISORY}


@router.get("/{module_name}")
async def get_module(
    module_name: str,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if module_name not in MODULE_NAMES:
        raise HTTPException(404, f"Unknown module: {module_name}")

    if module_name == "lockup":
        from app.api.routes.module_crud import list_lockup

        return await list_lockup(ctx=ctx, db=db)
    if module_name == "pocso":
        return await _pocso(ctx, db)
    if module_name == "anti-corruption":
        return await _anti_corruption(ctx, db)
    if module_name == "gang-network":
        return await _gang_network(ctx, db)
    if module_name == "cases":
        return await _cases_list(ctx, db)
    if module_name == "financial-crime":
        graph_data = (await _gang_network(ctx, db)).get("graph", {})
        return _base("financial-crime", ctx, {"graph": graph_data, "detail": "Money-flow graph (case linkage)."})
    if module_name in ("history-sheets", "missing-persons", "cybercrime", "ndps"):
        return _base(module_name, ctx, {"detail": f"{module_name} registry — station scoped."})

    return _base(module_name, ctx, {"detail": f"{module_name} module operational."})


async def _cases_list(ctx: CurrentUserCtx, db: AsyncSession) -> dict:
    q = select(Case).where(Case.is_deleted.is_(False)).order_by(Case.priority_score.desc()).limit(50)
    if ctx.station_id and ctx.rank_level < 8:
        q = q.where(Case.station_id == ctx.station_id)
    rows = (await db.execute(q)).scalars().all()
    return _base(
        "cases",
        ctx,
        {
            "items": [
                {
                    "id": str(c.id),
                    "title": c.title,
                    "priority_score": c.priority_score,
                    "law_applicable": c.law_applicable,
                    "is_pocso": c.is_pocso,
                }
                for c in rows
            ],
        },
    )


async def _pocso(ctx: CurrentUserCtx, db: AsyncSession) -> dict:
    q = (
        select(Case, CasePerson, Person)
        .join(CasePerson, CasePerson.case_id == Case.id)
        .join(Person, Person.id == CasePerson.person_id)
        .where(Case.is_pocso.is_(True), CasePerson.role.in_(["victim", "survivor"]))
    )
    if ctx.station_id:
        q = q.where(Case.station_id == ctx.station_id)
    items = []
    redact = ctx.rank_level < 7
    for case, cp, person in (await db.execute(q.limit(50))).all():
        victim_name = "[REDACTED]" if redact else (person.full_name if person else "Unknown")
        items.append(
            {
                "case_id": str(case.id),
                "fir_number": case.fir_number,
                "victim_display": victim_name,
                "role": cp.role,
                "priority_score": case.priority_score,
                "victim_address": "[REDACTED]" if redact else None,
                "victim_phone": "[REDACTED]" if redact else None,
                "victim_dob": "[REDACTED]" if redact else None,
                "person_id": None if redact else str(person.id) if person else None,
            }
        )
    return _base(
        "pocso",
        ctx,
        {
            "items": items,
            "victim_fields": "redacted_below_inspector" if redact else "inspector_plus_visible",
            "videography_banner": "Mandatory videography for offences punishable 7+ years (BNSS/BNS).",
        },
    )


async def _anti_corruption(ctx: CurrentUserCtx, db: AsyncSession) -> dict:
    if ctx.rank_level < 9:
        raise HTTPException(403, "DSP+ required for anti-corruption module")
    # Demo dossiers — subject officer cannot view complaints where they are the subject
    items = [
        {
            "id": "ac-demo-001",
            "subject_badge": "AP009999",
            "status": "under_inquiry",
            "summary": "Alleged demand of bribe during licence verification",
        },
    ]
    visible = [i for i in items if i.get("subject_badge") != ctx.user.badge_number]
    if not visible:
        return _base(
            "anti-corruption",
            ctx,
            {
                "items": [],
                "detail": "You cannot view anti-corruption complaints where you are the subject officer.",
                "rls": "subject_officer_excluded",
            },
        )
    return _base("anti-corruption", ctx, {"items": visible, "detail": "DSP+ anti-corruption registry (station/district scope)."})


async def _gang_network(ctx: CurrentUserCtx, db: AsyncSession) -> dict:
    q = select(Case).where(Case.is_deleted.is_(False))
    if ctx.station_id and ctx.rank_level < 8:
        q = q.where(Case.station_id == ctx.station_id)
    cases = (await db.execute(q.limit(80))).scalars().all()
    section_clusters: dict[str, list[str]] = {}
    for c in cases:
        for sec in c.sections_charged or []:
            section_clusters.setdefault(sec, []).append(str(c.id))
    nodes = [{"id": f"sec-{k}", "label": f"§{k}", "type": "section_cluster"} for k in list(section_clusters.keys())[:20]]
    edges = []
    for sec, case_ids in section_clusters.items():
        if len(case_ids) < 2:
            continue
        hub = f"sec-{sec}"
        for cid in case_ids[:5]:
            nid = f"case-{cid}"
            nodes.append({"id": nid, "label": cid[:8], "type": "case"})
            edges.append({"from": hub, "to": nid, "weight": 1})
    return _base(
        "gang-network",
        ctx,
        {
            "graph": {"nodes": nodes[:40], "edges": edges[:60], "render": "3d_force_graph"},
            "note": "Links derived from shared charged sections — no person risk scores.",
        },
    )


@router.get("/intelligence/predict")
async def crime_predict(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    from app.api.routes.stubs import fir_pins

    pins = (await fir_pins(ctx=ctx, db=db)).get("pins", [])
    return predict_hotspots(pins)
