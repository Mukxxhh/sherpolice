#!/usr/bin/env python3
"""RBAC + security integration checks — run: python scripts/rbac_test.py"""

from __future__ import annotations

import sys

sys.path.insert(0, "backend")

from app.core.audit_hmac import audit_payload, sign_audit
from app.core.rbac import RANKS, normalize_rank, rank_level, require_min_rank
from app.core.security import create_access_token, decode_token
from app.services.embed_service import VECTOR_SIZE, embed_text
from app.services.law_utils import law_applicable_for_incident
from app.services.priority_engine import calculate_priority_score
from datetime import date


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


def test_law_dual_ipc_bns() -> None:
    assert law_applicable_for_incident(date(2024, 6, 1)) == "IPC"
    assert law_applicable_for_incident(date(2024, 7, 2)) == "BNS"


def test_pocso_priority_override() -> None:
    normal = calculate_priority_score(
        sections_charged=["379"],
        reported_date=date.today(),
        victim_vulnerability_category=None,
        charge_sheet_deadline=None,
        is_uapa=False,
        is_pocso=False,
        trafficking_risk_score=0,
        is_sc_st_act=False,
        victim_count=1,
    )
    pocso = calculate_priority_score(
        sections_charged=["376"],
        reported_date=date.today(),
        victim_vulnerability_category=None,
        charge_sheet_deadline=None,
        is_uapa=False,
        is_pocso=True,
        trafficking_risk_score=0,
        is_sc_st_act=False,
        victim_count=1,
    )
    assert pocso > normal


def test_mfa_challenge_token_type() -> None:
    token = create_access_token(subject="u1", extra_claims={"typ": "mfa_challenge"})
    assert decode_token(token)["typ"] == "mfa_challenge"


def test_rank_inspector_map_unlock() -> None:
    assert rank_level("INSPECTOR") < 8
    assert rank_level("DSP") == 8
    assert rank_level("SP") >= 9


def test_station_catalog_count() -> None:
    from app.db.data.stations_catalog import total_station_count

    assert total_station_count() == 281


def test_advisory_constant() -> None:
    from app.services.llm_router import ADVISORY

    assert "Advisory" in ADVISORY
    assert "IO" in ADVISORY or "SHO" in ADVISORY


def test_embed_provider_fallback() -> None:
    vec = embed_text("fallback embedding probe")
    assert len(vec) == VECTOR_SIZE


def test_voice_result_key_prefix() -> None:
    from app.services.redis_queue import VOICE_RESULT_PREFIX

    assert VOICE_RESULT_PREFIX.startswith("sher:voice:")


def main() -> int:
    tests = [
        test_rank_levels,
        test_min_rank,
        test_normalize,
        test_jwt_station_claim,
        test_audit_hmac_roundtrip,
        test_embedding_dim,
        test_map_scope_thresholds,
        test_law_dual_ipc_bns,
        test_pocso_priority_override,
        test_mfa_challenge_token_type,
        test_rank_inspector_map_unlock,
        test_station_catalog_count,
        test_advisory_constant,
        test_embed_provider_fallback,
        test_voice_result_key_prefix,
    ]
    for fn in tests:
        fn()
    print(f"rbac_test: OK ({len(tests)} checks)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
