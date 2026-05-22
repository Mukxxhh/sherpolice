"""FastAPI dependencies: DB session, current user."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rbac import normalize_rank
from app.core.security import decode_token, parse_uuid
from app.db.rls import set_rls_context
from app.db.session import get_db
from app.models.tables import User

security = HTTPBearer(auto_error=False)


class CurrentUserCtx:
    """Authenticated officer context from JWT."""

    def __init__(self, user: User) -> None:
        self.user = user
        self.id: UUID = user.id
        self.badge_number = user.badge_number
        self.full_name = user.full_name
        self.rank = normalize_rank(user.rank)
        self.rank_level = user.rank_level
        self.station_id = user.station_id
        self.district_ids = user.district_ids or []
        self.assistant_name = user.assistant_name
        self.preferred_language = user.preferred_language


async def get_current_user(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(security)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> CurrentUserCtx:
    if creds is None or creds.scheme.lower() != "bearer":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    try:
        payload = decode_token(creds.credentials)
    except JWTError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token") from exc
    sub = payload.get("sub")
    uid = parse_uuid(str(sub)) if sub else None
    if uid is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid subject")
    res = await db.execute(select(User).where(User.id == uid, User.is_active.is_(True)))
    user = res.scalar_one_or_none()
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User inactive or missing")
    ctx = CurrentUserCtx(user)
    await set_rls_context(
        db,
        rank_level=ctx.rank_level,
        station_id=ctx.station_id,
        district_ids=ctx.district_ids,
    )
    return ctx
