"""Write audit_log rows for mutating API requests."""

from __future__ import annotations

import logging
import uuid
from typing import Callable

from jose import JWTError
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.core.audit_hmac import audit_payload, request_body_hash, sign_audit
from app.core.config import get_settings
from app.core.security import decode_token
from app.db.session import SessionLocal
from app.models.tables import AuditLog

logger = logging.getLogger(__name__)

_MUTATING = {"POST", "PUT", "PATCH", "DELETE"}
_SKIP_PREFIXES = ("/health", "/docs", "/openapi.json", "/redoc")
# These endpoints must NOT have their body consumed by the middleware —
# the route handler needs to read it directly.
_NO_BODY_READ = ("/auth/login", "/auth/mfa/verify")


class AuditMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        path = request.url.path

        # Skip non-mutating or non-API paths entirely
        if request.method not in _MUTATING or any(path.startswith(p) for p in _SKIP_PREFIXES):
            return await call_next(request)
        if not path.startswith("/api/v1"):
            return await call_next(request)

        # Auth endpoints: do NOT read or replace the body.
        # Log with empty hash and let the route read it normally.
        if any(path.endswith(s) for s in _NO_BODY_READ):
            response = await call_next(request)
            try:
                await self._write_audit(request, response, b"", redact_body_hash=True)
            except Exception:
                logger.exception("audit_log write failed")
            return response

        # All other mutating endpoints: read body, reconstruct, log.
        body = await request.body()

        async def receive() -> dict:
            return {"type": "http.request", "body": body, "more_body": False}

        request = Request(request.scope, receive)
        response = await call_next(request)

        try:
            await self._write_audit(request, response, body, redact_body_hash=False)
        except Exception:
            logger.exception("audit_log write failed")

        return response

    async def _write_audit(
        self,
        request: Request,
        response: Response,
        body: bytes,
        *,
        redact_body_hash: bool = False,
    ) -> None:
        settings = get_settings()
        user_id: uuid.UUID | None = None
        badge: str | None = None
        rank: str | None = None
        rank_level: int | None = None
        station_id: uuid.UUID | None = None

        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            token = auth[7:].strip()
            try:
                payload = decode_token(token)
                if payload.get("typ") != "mfa_challenge":
                    sub = payload.get("sub")
                    if sub:
                        user_id = uuid.UUID(str(sub))
                    badge = payload.get("badge")
                    rank = payload.get("rank")
                    rank_level = payload.get("rank_level")
                    sid = payload.get("station_id")
                    if sid:
                        station_id = uuid.UUID(str(sid))
            except (JWTError, ValueError):
                pass

        path = request.url.path
        parts = path.strip("/").split("/")
        resource_type = parts[2] if len(parts) > 2 else None
        resource_id = parts[3] if len(parts) > 3 else None
        action = f"{request.method} {path}"
        ip = request.client.host if request.client else None
        req_hash = None if redact_body_hash else request_body_hash(body)
        payload_str = audit_payload(
            user_id=str(user_id) if user_id else None,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            ip_address=ip,
            response_status=response.status_code,
            request_hash=req_hash,
        )
        signature = sign_audit(payload_str, settings.audit_hmac_secret)

        async with SessionLocal() as session:
            from app.db.rls import set_rls_bypass

            await set_rls_bypass(session)
            session.add(
                AuditLog(
                    user_id=user_id,
                    user_badge=badge,
                    user_rank=rank,
                    user_rank_level=rank_level,
                    station_id=station_id,
                    action=action,
                    resource_type=resource_type,
                    resource_id=resource_id,
                    ip_address=ip,
                    user_agent=request.headers.get("user-agent"),
                    request_hash=req_hash,
                    response_status=response.status_code,
                    hmac_signature=signature,
                )
            )
            await session.commit()
