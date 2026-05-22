"""Location + time hotspot model — NO person risk scores."""

from __future__ import annotations

from datetime import datetime, timezone

ADVISORY = "Location/time advisory only — not individual risk scoring."


def predict_hotspots(
    pins: list[dict],
    hour: int | None = None,
) -> dict:
    """Aggregate FIR pins by coarse grid — no person identifiers."""
    hour = hour if hour is not None else datetime.now(timezone.utc).hour
    grid: dict[str, int] = {}
    for p in pins:
        lat = round(float(p.get("lat", 0)), 2)
        lng = round(float(p.get("lng", 0)), 2)
        key = f"{lat},{lng}"
        grid[key] = grid.get(key, 0) + 1

    hotspots = sorted(
        [{"lat": float(k.split(",")[0]), "lng": float(k.split(",")[1]), "count": v} for k, v in grid.items()],
        key=lambda x: x["count"],
        reverse=True,
    )[:10]

    return {
        "hour_utc": hour,
        "hotspots": hotspots,
        "person_risk_scores": None,
        "policy": "location_and_time_only",
        "advisory": ADVISORY,
    }
