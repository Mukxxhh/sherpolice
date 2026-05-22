# SHER — Gap analysis (prompt vs implementation)

This document tracks **remaining gaps** after Phase 0 scaffolding. Your master prompt is very complete; these are the items to resolve during implementation.

## Internal inconsistencies in the prompt

| Issue | Resolution |
|-------|------------|
| Rule numbers skip 15 → 16 | Cosmetic; keep RULE 14 (workers) and RULE 16 (map) as-is or renumber in docs only. |
| `mapScope` uses `rank_level >= 13` for STATE vs RBAC (DIG=13, IG=14) | Align map tiers with **same numeric thresholds** as `rbac.py` (single source of truth). |
| Section 6 system prompt says "Use your knowledge of IPC/BNS" for legal | Tier 2 must still be **database-backed** in code; LLM paraphrases only seeded rows (avoid model drift). |
| `cases` RLS uses `fir_origin_station_id` OR `station_id` OR `rank >= 8` | Tighten circle/district/state access using `district_ids` / org tables — "rank >= 8" is too broad for circle officers. |
| BNSS section numbers in examples (173, 176, 194, 47A) | Verify against official Bare Act / Gazette; mark `TODO` in seeds until legally verified. |
| IT Act `66A` in `law_type` seed list | 66A struck down — seed as `inactive` or omit from active reference UI. |
| Service count "9" vs listed 11 | Treat as **11 containers**: postgres, redis, qdrant, minio, ollama, backend, ocr-worker, whisper-worker, alert-worker, frontend, nginx. |

## Schema / SQL ordering

- `case_persons` references `cases(id)` before `cases` exists in a single migration file — **Alembic must create tables in dependency order** (or use deferred FKs).
- Add indexes: `(station_id, reported_date)`, `(case_id)`, GIN for `sections_charged` if needed for analytics.

## Not yet in repo (post Phase 0)

- **Alembic migrations** implementing Section 4 + Section 17 tables (cctv_cameras, accident_blackspots, fir_acknowledgments, lockup_register, etc.).
- **`is_accused_in_custody`, `custody_start_date`** on `cases` (referenced in Section 14 BNSS calculator but missing from `cases` DDL in prompt).
- **CCTNS / state systems** — integration stubs only.
- **PDF pipeline** (WeasyPrint vs Puppeteer) — pick one; WeasyPrint is lighter in Docker.
- **Legal disclaimer** — two phrasings in prompt ("Advisory only — IO/SHO" vs "verifying officer"); unify in i18n.
- **Google Street View** link (17A) — optional third-party; document privacy policy.
- **ARQ** wiring: shared `arq` settings module, Redis DB index separation from cache.
- **E2E tests** for RLS, anti-corruption subject block, map 403 for JWT station override.

## Phase 0 delivered in this commit

- `infrastructure/docker/docker-compose.yml` — all services, healthchecks (Postgres + Redis), networks.
- `.env.example` — variables for compose + apps.
- `infrastructure/docker/nginx.conf` — reverse proxy + security headers from 17G.
- Minimal **backend**, **frontend**, **workers** Dockerfiles and entrypoints so `docker compose build` succeeds.
- **MinIO**: no container `healthcheck` (official image lacks `mc`/curl); rely on `service_started`.
- **Backend** exposes `/api/v1/*` (for Nginx `/api/` proxy) and `/health` (direct probes).

Run from repo root:

```bash
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env up --build
```

Copy `.env.example` to `.env` and set secrets before running.
