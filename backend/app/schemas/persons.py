"""Person schemas."""

from __future__ import annotations

from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field


class PersonCreate(BaseModel):
    full_name: str = Field(min_length=1)
    aliases: list[str] | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    address: str | None = None
    father_name: str | None = None


class PersonOut(BaseModel):
    id: UUID
    full_name: str
    aliases: list[str] | None
    date_of_birth: date | None
    gender: str | None
    address: str | None
    district: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class CasePersonLink(BaseModel):
    person_id: UUID
    role: str = "accused"
    bail_status: str | None = None
    is_juvenile: bool = False
    notes: str | None = None


class CasePersonOut(BaseModel):
    id: UUID
    case_id: UUID
    person_id: UUID
    role: str
    person_name: str
    bail_status: str | None

    model_config = {"from_attributes": True}
