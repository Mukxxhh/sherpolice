"""Pydantic schemas — cases."""

from __future__ import annotations

from datetime import date, datetime, time
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class CaseCreate(BaseModel):
    title: str = Field(min_length=1, max_length=2000)
    incident_date: date
    incident_time: time | None = None
    reported_date: date | None = None
    fir_number: str | None = None
    fir_origin_station_id: UUID | None = None
    station_id: UUID | None = None
    sections_charged: list[str] | None = None
    category: str | None = None
    location: str | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    victim_count: int = 1
    is_pocso: bool = False
    is_ndps: bool = False
    is_cybercrime: bool = False
    is_sc_st_act: bool = False
    is_uapa: bool = False
    trafficking_risk_score: int = 0


class CaseUpdate(BaseModel):
    title: str | None = None
    status: str | None = None
    sections_charged: list[str] | None = None
    category: str | None = None
    location: str | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    assigned_io_id: UUID | None = None
    is_pocso: bool | None = None
    trafficking_risk_score: int | None = None


class ZeroFirTransfer(BaseModel):
    target_station_id: UUID
    reason: str = Field(min_length=3, max_length=2000)


class CaseOut(BaseModel):
    id: UUID
    fir_number: str | None
    case_number: str | None
    fir_origin_station_id: UUID | None
    station_id: UUID
    title: str
    incident_date: date
    law_applicable: str
    sections_charged: list[str] | None
    category: str | None
    priority_score: int
    priority_level: str
    status: str
    location: str | None
    victim_count: int
    is_pocso: bool
    trafficking_risk_score: int
    charge_sheet_deadline: date | None = None
    charge_sheet_status: str | None = None
    transfer_history: list[Any] | None = None
    created_at: datetime

    model_config = {"from_attributes": True}
