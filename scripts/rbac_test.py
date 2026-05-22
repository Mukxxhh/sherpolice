#!/usr/bin/env python3
"""RBAC + security integration checks — run: python scripts/rbac_test.py"""

from __future__ import annotations

import sys

sys.path.insert(0, "backend")

from app.core.audit_hmac import audit_payload, sign_audit
from app.core.rbac import RANKS, normalize_rank, rank_level, require_min_rank
from app.core.security import create_access_token, decode_token
from app.services.qdrant_client import embed_text, VECTOR_SIZE


def test_rank_levels() -> None:
    assert rank_level("DGP") == 16
    assert rank_level("PC") == 3
    assert rank_level("INSPECTOR") == 7


def test_min_rank() -> None:
    assert require_min_rank("DSP", ["DSP"]) is True
    assert require_min_rank("PC", ["DSP"]) is False
    assert require_min_rank("DGP", ["SI"]) is True


def test_normalize() -> None:
    assert normalize_rank("sho") == "INSPECTOR"
    assert len(RANKS) >= 16


def test_jwt_station_claim() -> None:
    token = create_access_token(
        subject="00000000-0000-0000-0000-000000000001",
        extra_claims={"typ": "access", "rank_level": 7, "station_id": "00000000-0000-0000-0000-000000000002"},
    )
    payload = decode_token(token)
    assert payload["rank_level"] == 7
    assert payload["station_id"] == "00000000-0000-0000-0000-000000000002"


def test_audit_hmac_roundtrip() -> None:
    secret = "test_secret_min_32_chars___________"
    payload = audit_payload(
        user_id="u1",
        action="POST /api/v1/cases",
        resource_type="cases",
        resource_id="c1",
        ip_address="127.0.0.1",
        response_status=201,
        request_hash=None,
    )
    sig = sign_audit(payload, secret)
    assert sign_audit(payload, secret) == sig


def test_embedding_dim() -> None:
    vec = embed_text("FIR theft section 379")
    assert len(vec) == VECTOR_SIZE
    assert abs(sum(x * x for x in vec) ** 0.5 - 1.0) < 0.01


def test_map_scope_thresholds() -> None:
    from app.api.routes.stubs import map_scope_for_rank

    assert map_scope_for_rank(3) == "STATION"
    assert map_scope_for_rank(8) == "CIRCLE"
    assert map_scope_for_rank(11) == "DISTRICT"
    assert map_scope_for_rank(14) == "STATE"


def main() -> int:
    test_rank_levels()
    test_min_rank()
    test_normalize()
    test_jwt_station_claim()
    test_audit_hmac_roundtrip()
    test_embedding_dim()
    test_map_scope_thresholds()
    print("rbac_test: OK (8 checks)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
