"""Tamper-evident audit log signatures."""

from __future__ import annotations

import hashlib
import hmac
import json
from typing import Any


def audit_payload(
    *,
    user_id: str | None,
    action: str,
    resource_type: str | None,
    resource_id: str | None,
    ip_address: str | None,
    response_status: int | None,
    request_hash: str | None,
) -> str:
    return json.dumps(
        {
            "user_id": user_id,
            "action": action,
            "resource_type": resource_type,
            "resource_id": resource_id,
            "ip_address": ip_address,
            "response_status": response_status,
            "request_hash": request_hash,
        },
        sort_keys=True,
        separators=(",", ":"),
    )


def sign_audit(payload: str, secret: str) -> str:
    return hmac.new(secret.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()


def request_body_hash(body: bytes | None) -> str | None:
    if not body:
        return None
    return hashlib.sha256(body).hexdigest()
