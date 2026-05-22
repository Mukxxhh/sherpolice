"""HMAC audit log verification job — runnable worker."""

from __future__ import annotations

import asyncio
import logging
import os
from datetime import datetime, timezone

from sqlalchemy import select

from app.core.audit_hmac import audit_payload, sign_audit
from app.core.config import get_settings
from app.db.session import SessionLocal
from app.models.tables import AuditLog

logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
log = logging.getLogger("sher.audit_verify")


async def verify_batch(limit: int = 500) -> tuple[int, int]:
    settings = get_settings()
    secret = settings.audit_hmac_secret
    ok = 0
    bad = 0
    async with SessionLocal() as session:
        from app.db.rls import set_rls_bypass

        await set_rls_bypass(session)
        rows = (await session.execute(select(AuditLog).order_by(AuditLog.id.desc()).limit(limit))).scalars().all()
        for row in rows:
            payload_str = audit_payload(
                user_id=str(row.user_id) if row.user_id else None,
                action=row.action,
                resource_type=row.resource_type,
                resource_id=row.resource_id,
                ip_address=str(row.ip_address) if row.ip_address else None,
                response_status=row.response_status,
                request_hash=row.request_hash,
            )
            expected = sign_audit(payload_str, secret)
            if expected == row.hmac_signature:
                ok += 1
            else:
                bad += 1
                log.warning("audit HMAC mismatch id=%s action=%s", row.id, row.action)
    return ok, bad


async def run() -> None:
    interval = int(os.environ.get("AUDIT_VERIFY_INTERVAL_SEC", "300"))
    log.info("audit-verify worker started (interval=%ss)", interval)
    while True:
        try:
            ok, bad = await verify_batch()
            log.info("audit-verify tick %s verified=%s failed=%s", datetime.now(timezone.utc).isoformat(), ok, bad)
        except Exception as exc:
            log.exception("audit-verify failed: %s", exc)
        await asyncio.sleep(interval)


def main() -> None:
    asyncio.run(run())


if __name__ == "__main__":
    main()
