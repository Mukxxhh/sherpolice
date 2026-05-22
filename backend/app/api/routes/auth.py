"""Authentication routes — login lockout, MFA, JWT."""

from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.rate_limit import limiter, login_rate_limit
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUserCtx, get_current_user
from app.core.config import get_settings  # noqa: F401  (kept for future rate-limit use)
from app.core.mfa import (
    decrypt_mfa_secret,
    encrypt_mfa_secret,
    generate_totp_secret,
    provisioning_uri,
    verify_totp,
)
from app.core.rbac import normalize_rank
from app.core.security import create_access_token, decode_token, verify_password
from app.db.seed import bootstrap_org_and_user
from app.db.session import get_db
from app.models.tables import User

from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    MeResponse,
    MfaDisableRequest,
    MfaEnableRequest,
    MfaSetupResponse,
    MfaVerifyRequest,
    TokenResponse,
    UserOut,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_for_user(user: User) -> tuple[str, int]:
    settings = get_settings()
    token = create_access_token(
        subject=str(user.id),
        extra_claims={
            "typ": "access",
            "rank": normalize_rank(user.rank),
            "rank_level": user.rank_level,
            "station_id": str(user.station_id) if user.station_id else None,
            "badge": user.badge_number,
        },
    )
    return token, settings.access_token_expire_minutes * 60


def _mfa_challenge_token(user: User) -> str:
    return create_access_token(
        subject=str(user.id),
        extra_claims={"typ": "mfa_challenge", "badge": user.badge_number},
        expires_delta=timedelta(minutes=5),
    )


async def _apply_failed_login(user: User, db: AsyncSession) -> None:
    settings = get_settings()
    user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
    if user.failed_login_attempts >= settings.login_max_failed_attempts:
        user.locked_until = datetime.now(timezone.utc) + timedelta(minutes=settings.login_lockout_minutes)
    await db.commit()


def _check_account_lock(user: User) -> None:
    if user.locked_until is None:
        return
    now = datetime.now(timezone.utc)
    locked = user.locked_until
    if locked.tzinfo is None:
        locked = locked.replace(tzinfo=timezone.utc)
    if locked > now:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            f"Account locked until {locked.isoformat()}. Contact your SHO.",
        )


@router.post("/login", response_model=LoginResponse)
@limiter.limit(login_rate_limit)
async def login(
    request: Request,
    body: LoginRequest,
    db: AsyncSession = Depends(get_db),
) -> LoginResponse:
    settings = get_settings()
    res = await db.execute(select(User).where(User.badge_number == body.badge_number.strip()))
    user = res.scalar_one_or_none()
    if user is None or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")

    _check_account_lock(user)

    if not verify_password(body.password, user.hashed_password):
        await _apply_failed_login(user, db)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")

    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login = datetime.now(timezone.utc)
    if body.station_id:
        from uuid import UUID as PyUUID

        try:
            sid = PyUUID(body.station_id.strip())
            if user.station_id is None or user.rank_level >= 8:
                user.station_id = sid
        except ValueError:
            pass
    await db.commit()

    if user.mfa_enabled:
        return LoginResponse(
            mfa_required=True,
            mfa_challenge_token=_mfa_challenge_token(user),
        )

    token, expires = _token_for_user(user)
    return LoginResponse(access_token=token, expires_in=expires)


@router.post("/mfa/verify", response_model=TokenResponse)
async def verify_mfa_login(
    body: MfaVerifyRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    try:
        payload = decode_token(body.mfa_challenge_token)
    except JWTError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid MFA challenge") from exc
    if payload.get("typ") != "mfa_challenge":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid MFA challenge")

    uid = payload.get("sub")
    if not uid:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid MFA challenge")

    user = await db.get(User, uid)
    if user is None or not user.is_active or not user.mfa_enabled or not user.mfa_secret:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "MFA not configured")

    secret = decrypt_mfa_secret(user.mfa_secret)
    if secret is None or not verify_totp(secret, body.code):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid MFA code")

    token, expires = _token_for_user(user)
    return TokenResponse(access_token=token, expires_in=expires)


@router.post("/mfa/setup", response_model=MfaSetupResponse)
async def mfa_setup(
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MfaSetupResponse:
    settings = get_settings()
    if ctx.rank_level < settings.mfa_required_min_rank_level:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "MFA setup requires SI rank or above")
    secret = generate_totp_secret()
    user = ctx.user
    user.mfa_secret = encrypt_mfa_secret(secret)
    user.mfa_enabled = False
    await db.commit()
    return MfaSetupResponse(
        secret=secret,
        provisioning_uri=provisioning_uri(secret=secret, badge_number=user.badge_number),
    )


@router.post("/mfa/enable", response_model=UserOut)
async def mfa_enable(
    body: MfaEnableRequest,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> User:
    user = ctx.user
    if not user.mfa_secret:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Call /auth/mfa/setup first")
    secret = decrypt_mfa_secret(user.mfa_secret)
    if secret is None or not verify_totp(secret, body.code):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid MFA code")
    user.mfa_enabled = True
    await db.commit()
    await db.refresh(user)
    return user


@router.post("/mfa/disable", response_model=UserOut)
async def mfa_disable(
    body: MfaDisableRequest,
    ctx: CurrentUserCtx = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> User:
    user = ctx.user
    if not verify_password(body.password, user.hashed_password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid password")
    if user.mfa_secret:
        secret = decrypt_mfa_secret(user.mfa_secret)
        if secret is None or not verify_totp(secret, body.code):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid MFA code")
    user.mfa_enabled = False
    user.mfa_secret = None
    await db.commit()
    await db.refresh(user)
    return user


@router.get("/me", response_model=MeResponse)
async def me(ctx: CurrentUserCtx = Depends(get_current_user)) -> MeResponse:
    u = ctx.user
    return MeResponse(
        user=UserOut(
            id=u.id,
            badge_number=u.badge_number,
            full_name=u.full_name,
            rank=normalize_rank(u.rank),
            rank_level=u.rank_level,
            station_id=u.station_id,
            assistant_name=u.assistant_name,
            preferred_language=u.preferred_language,
            mfa_enabled=u.mfa_enabled,
            force_password_change=u.force_password_change,
        )
    )


@router.post("/bootstrap", response_model=dict)
async def bootstrap_dev(db: AsyncSession = Depends(get_db)) -> dict:
    """Create org + NTR stations + INSPECTOR user (development only)."""
    settings = get_settings()
    if settings.environment != "development" and os.getenv("ALLOW_BOOTSTRAP", "").lower() not in {
        "1",
        "true",
        "yes",
    }:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Not found")

    result = await bootstrap_org_and_user(
        db,
        badge=os.getenv("BOOTSTRAP_BADGE", "AP000001"),
        password=os.getenv("BOOTSTRAP_PASSWORD", "ChangeMe#12345"),
        full_name=os.getenv("BOOTSTRAP_NAME", "Station Admin"),
    )
    result["hint"] = "Change password after first login. SI+ should enable MFA in Settings."
    return result
