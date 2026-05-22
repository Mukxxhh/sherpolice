"""Task management routes."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.models.tables import Task
from app.schemas.tasks import TaskComplete, TaskCreate, TaskOut

router = APIRouter(prefix="/tasks", tags=["tasks"])


def _task_query(ctx: CurrentUserCtx):
    q = select(Task)
    if ctx.rank_level < 8 and ctx.station_id:
        q = q.where(Task.station_id == ctx.station_id)
    if ctx.rank_level < 6:
        q = q.where(Task.assigned_to_id == ctx.id)
    return q


@router.get("", response_model=list[TaskOut])
async def list_tasks(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    status_filter: str | None = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=200),
) -> list[Task]:
    q = _task_query(ctx).order_by(Task.due_date.asc()).limit(limit)
    if status_filter:
        q = q.where(Task.status == status_filter)
    res = await db.execute(q)
    return list(res.scalars().all())


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(
    body: TaskCreate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Task:
    if ctx.rank_level < 5:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient rank")
    if ctx.station_id is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "User has no station")

    task = Task(
        id=uuid.uuid4(),
        station_id=ctx.station_id,
        case_id=body.case_id,
        title=body.title,
        description=body.description,
        task_type=body.task_type,
        source="manual",
        assigned_to_id=body.assigned_to_id or ctx.id,
        assigned_by_id=ctx.id,
        due_date=body.due_date,
        due_time=body.due_time,
        priority=body.priority,
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


@router.put("/{task_id}/complete", response_model=TaskOut)
async def complete_task(
    task_id: uuid.UUID,
    body: TaskComplete,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Task:
    q = _task_query(ctx).where(Task.id == task_id)
    res = await db.execute(q)
    task = res.scalar_one_or_none()
    if task is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    task.status = "completed"
    task.completed_at = datetime.now(timezone.utc)
    task.completed_by_id = ctx.id
    task.completion_notes = body.completion_notes
    await db.commit()
    await db.refresh(task)
    return task
