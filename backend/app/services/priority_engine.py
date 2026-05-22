"""Priority scoring (master prompt Section 9) — simplified section keys."""

from __future__ import annotations

from datetime import date
from decimal import Decimal


def _compute_weighted(
    *,
    sections_charged: list[str] | None,
    reported_date: date,
    victim_vulnerability_category: str | None,
    charge_sheet_deadline: date | None,
) -> int:
    sections = sections_charged or []
    severity_map: dict[str, int] = {
        "IPC_302": 100,
        "BNS_103": 100,
        "IPC_376": 95,
        "BNS_63": 95,
        "BNS_111": 95,
        "IPC_307": 90,
        "BNS_109": 90,
        "ACID_ATTACK": 90,
        "IPC_364A": 85,
        "BNS_140": 85,
        "IPC_395": 80,
        "BNS_310": 80,
        "NDPS_COMMERCIAL": 75,
        "IPC_392": 70,
        "BNS_304": 70,
        "BNS_106": 65,
        "IPC_498A": 50,
        "BNS_85": 50,
        "IPC_420": 40,
        "BNS_318": 40,
        "IPC_379": 30,
        "BNS_303": 30,
    }
    sev = max((severity_map.get(s, 20) for s in sections), default=20)
    severity_score = sev * 0.40

    today = date.today()
    days = (today - reported_date).days
    days_score = min(days / 90, 1.0) * 100 * 0.25

    vuln_map = {
        "child_under_12": 100,
        "child_under_18": 85,
        "disabled": 85,
        "woman": 75,
        "sc_st": 75,
        "senior_60plus": 70,
        "default": 30,
    }
    vuln = vuln_map.get(victim_vulnerability_category or "default", 30)
    vuln_score = vuln * 0.20

    if charge_sheet_deadline:
        days_left = (charge_sheet_deadline - today).days
        if days_left <= 0:
            dl = 100
        elif days_left <= 3:
            dl = 95
        elif days_left <= 7:
            dl = 85
        elif days_left <= 14:
            dl = 60
        else:
            dl = 10
    else:
        dl = 0
    deadline_score = dl * 0.15

    total = severity_score + days_score + vuln_score + deadline_score
    return min(int(total), 100)


def calculate_priority_score(
    *,
    sections_charged: list[str] | None,
    reported_date: date,
    victim_vulnerability_category: str | None,
    charge_sheet_deadline: date | None,
    is_uapa: bool,
    is_pocso: bool,
    trafficking_risk_score: int,
    is_sc_st_act: bool,
    victim_count: int,
) -> int:
    if is_uapa or any(s in (sections_charged or []) for s in ("BNS_113", "UAPA")):
        return 100
    weighted = _compute_weighted(
        sections_charged=sections_charged,
        reported_date=reported_date,
        victim_vulnerability_category=victim_vulnerability_category,
        charge_sheet_deadline=charge_sheet_deadline,
    )
    if is_pocso:
        return max(95, weighted)
    if trafficking_risk_score >= 70:
        return max(90, weighted)
    if is_sc_st_act:
        return max(85, weighted)
    if victim_count >= 50:
        return max(85, weighted)
    return weighted


def priority_level_from_score(score: int) -> str:
    if score >= 90:
        return "critical"
    if score >= 70:
        return "high"
    if score >= 40:
        return "medium"
    return "low"
