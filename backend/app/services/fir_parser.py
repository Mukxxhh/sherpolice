"""FIR document parser stub — extracts fields from OCR text."""

from __future__ import annotations

import re
from datetime import date

ADVISORY = "Parsed fields are advisory — IO must verify before FIR registration."


def parse_fir_text(text: str) -> dict:
    """Heuristic stub; full ML parser is future work."""
    fields: dict[str, str | None] = {
        "complainant_name": None,
        "incident_date": None,
        "location": None,
        "sections_hint": [],
    }
    if not text:
        return {"fields": fields, "confidence": 0.0, "advisory": ADVISORY, "status": "empty"}

    m = re.search(r"complainant[:\s]+([A-Za-z\s\.]{3,80})", text, re.I)
    if m:
        fields["complainant_name"] = m.group(1).strip()

    dm = re.search(r"(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})", text)
    if dm:
        fields["incident_date"] = dm.group(1)

    loc = re.search(r"(?:place|location|at)[:\s]+(.{10,120})", text, re.I)
    if loc:
        fields["location"] = loc.group(1).strip()[:120]

    sec = re.findall(r"\b(?:IPC|BNS|IT Act|NDPS)\s*[§]?\s*[\d]+[A-Za-z]*", text, re.I)
    fields["sections_hint"] = list(dict.fromkeys(sec))[:10]

    return {
        "fields": fields,
        "confidence": 0.35,
        "parsed_at": date.today().isoformat(),
        "advisory": ADVISORY,
        "status": "stub",
    }
