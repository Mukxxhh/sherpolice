"""Dual-law helper: offence statute label from incident date."""

from __future__ import annotations

from datetime import date

CUTOFF = date(2024, 7, 1)


def law_applicable_for_incident(incident_date: date) -> str:
    return "BNS" if incident_date >= CUTOFF else "IPC"
