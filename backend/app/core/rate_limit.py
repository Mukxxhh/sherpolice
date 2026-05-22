"""SlowAPI rate limiter (Redis-backed when available, in-memory fallback)."""

from __future__ import annotations

from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import get_settings


limiter = Limiter(key_func=get_remote_address, default_limits=[])


def login_rate_limit() -> str:
    return f"{get_settings().rate_limit_login_per_minute}/minute"


def ai_rate_limit() -> str:
    return f"{get_settings().rate_limit_ai_per_minute}/minute"
