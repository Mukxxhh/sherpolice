"""GD entry schemas."""

from __future__ import annotations

from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field


class GdCreate(BaseModel):
    summary: str = Field(min_length=1)
    entry_type: str = "COMPLAINT"
    case_id: UUID | None = None


class GdOut(BaseModel):
    id: UUID
    station_id: UUID
    gd_number: str
    entry_date: date
    entry_type: str | None
    summary: str
    entered_by_id: UUID | None
    case_id: UUID | None
    fir_registered: bool
    created_at: datetime

    model_config = {"from_attributes": True}
