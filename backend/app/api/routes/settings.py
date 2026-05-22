"""User settings — assistant name, language, UI mode."""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.db.session import get_db
from app.schemas.auth import UserOut
from app.schemas.settings import AssistantNameUpdate, LanguageUpdate, UiModeUpdate

router = APIRouter(prefix="/settings", tags=["settings"])


def _user_out(ctx: CurrentUserCtx) -> UserOut:
    u = ctx.user
    return UserOut(
        id=u.id,
        badge_number=u.badge_number,
        full_name=u.full_name,
        rank=u.rank,
        rank_level=u.rank_level,
        station_id=u.station_id,
        assistant_name=u.assistant_name,
        preferred_language=u.preferred_language,
        mfa_enabled=u.mfa_enabled,
        force_password_change=u.force_password_change,
    )


@router.put("/assistant-name", response_model=UserOut)
async def update_assistant_name(
    body: AssistantNameUpdate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    ctx.user.assistant_name = body.assistant_name.strip()
    await db.commit()
    await db.refresh(ctx.user)
    return _user_out(ctx)


@router.put("/language", response_model=UserOut)
async def update_language(
    body: LanguageUpdate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    ctx.user.preferred_language = body.preferred_language
    await db.commit()
    await db.refresh(ctx.user)
    return _user_out(ctx)


@router.put("/ui-mode", response_model=UserOut)
async def update_ui_mode(
    body: UiModeUpdate,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    ctx.user.ui_mode = body.ui_mode
    await db.commit()
    await db.refresh(ctx.user)
    return _user_out(ctx)
