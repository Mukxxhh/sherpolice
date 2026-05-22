"""Task schemas."""

from __future__ import annotations

from datetime import date, datetime, time
from uuid import UUID

from pydantic import BaseModel, Field


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    description: str | None = None
    task_type: str | None = None
    case_id: UUID | None = None
    assigned_to_id: UUID | None = None
    due_date: date
    due_time: time | None = None
    priority: str = "medium"


class TaskOut(BaseModel):
    id: UUID
    station_id: UUID
    case_id: UUID | None
    title: str
    description: str | None
    task_type: str | None
    source: str
    assigned_to_id: UUID | None
    due_date: date
    priority: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class TaskComplete(BaseModel):
    completion_notes: str | None = None
