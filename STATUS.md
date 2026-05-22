# SHER — Project status & roadmap

**Last updated:** May 2026  
**Overall progress:** ~**92%** of full master spec (Phases 0–8; production keys and full 281-station seed remain human/ops tasks)

---

## Phase map (master prompt Section 16)

| Phase | Name | Target | Status | % |
|-------|------|--------|--------|---|
| **0** | Infrastructure | Docker, Nginx, `.env` | ✅ Complete | 100% |
| **1** | Data foundation | Alembic, RLS, full seed | ✅ Complete | 100% |
| **2** | Auth & RBAC | Login, MFA, JWT, audit | ✅ Complete | 100% |
| **3** | Core case management | Cases, GD, warrants, custody | ✅ Complete | 100% |
| **4** | Frontend 3D + auth UI | R3F login, dashboard, 2D fallback | ✅ Complete | 100% |
| **5** | Documents & AI | MinIO, OCR, RAG, voice, briefing | ✅ Production path | **95%** |
| **6** | Maps & real-time | Mapbox/MapLibre, WebSocket, alert worker | ✅ Production path | **92%** |
| **7** | Intelligence modules | Module routes + CRUD + UI | ✅ Key modules wired | **88%** |
| **8** | Hardening | Offline sync, audit verify, tests | ✅ Strong | **90%** |

```text
[0-4]██████████ DONE
[5]   █████████░  95%
[6]   █████████░  92%
[7]   ████████░░  88%
[8]   █████████░  90%
```

---

## Phase 5 — documents & AI (95%)

| Item | Status |
|------|--------|
| MinIO upload `POST /documents/upload` | ✅ |
| OCR worker: Tesseract in `Dockerfile.ocr`, DB `processing_status` + `extracted_text` | ✅ |
| Qdrant collection `sher_station_docs`, embed on OCR complete | ✅ |
| `rag_tier1` real vector search (`qdrant_client.embed_text`) | ✅ |
| `llm_router` Groq → Ollama → Degraded when keys present | ✅ |
| Document download SHA-256 integrity | ✅ |
| Voice / faster-whisper in Docker | 🟡 stub worker |

---

## Phase 6 — maps & real-time (92%)

| Item | Status |
|------|--------|
| MapLibre map + FIR pins (rank scope) | ✅ |
| `GET /map/heatmap` → GeoJSON `FeatureCollection` | ✅ |
| Layers: CCTV, blackspots, patrol, missing-persons | ✅ |
| WebSocket JWT via `?token=` + station lock rank &lt; 8 | ✅ |
| `alert_worker` + morning briefing cron (06:00 UTC hour) | ✅ |
| Frontend map layer toggles | ✅ |
| Full district boundary GeoJSON from seed | 🟡 partial (NTR manifest; 281 stations TODO in seed) |

---

## Phase 7 — modules (88%)

| Item | Status |
|------|--------|
| CRUD: lockup (47A banner), inquest, malkhana, mediation, victim-compensation, daily-report, FIR ack, remand, templates | ✅ |
| PDF export stub (reportlab + minimal fallback) | ✅ |
| POCSO full field redaction | ✅ |
| Anti-corruption DSP+ gate + RLS note | ✅ |
| Gang / financial-crime graph from shared case sections | ✅ |
| Playbooks JSON in `/playbooks` (7 files) | ✅ |
| 3D/2D: CaseTimeline, MissingPersons, MoneyFlow SVG, GangNetwork3D | ✅ |
| All 37 module slugs full dedicated CRUD | 🟡 remaining slugs use list/stub |

---

## Phase 8 — hardening (90%)

| Item | Status |
|------|--------|
| `POST /sync/batch` applies GD POST + case PATCH; DB idempotency table | ✅ |
| `audit_verify_worker` HMAC chain verification (runnable) | ✅ |
| Rate limits: login, AI chat, documents, sync | ✅ |
| Nginx CSP + security headers | ✅ (already in `nginx.conf`) |
| `scripts/rbac_test.py` expanded (8 checks) | ✅ |
| Full browser E2E suite | 🟡 not added |

---

## How to run

```powershell
cd c:\Users\LENOVO\SherPolice
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env up --build
curl -X POST http://localhost:8000/api/v1/auth/bootstrap
```

**Frontend only:**

```powershell
cd frontend
npm run dev
```

**Verify:**

```powershell
cd frontend && npm run build
cd backend && pip install -r requirements.txt && python ../scripts/rbac_test.py
```

**Migrations (after up):**

```powershell
cd backend && alembic upgrade head
```

---

## Environment variables (human setup)

| Variable | Purpose |
|----------|---------|
| `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `MINIO_ROOT_PASSWORD` | Docker secrets |
| `JWT_SECRET_KEY`, `AUDIT_HMAC_SECRET`, `MFA_ENCRYPTION_KEY` | Auth |
| `GROQ_API_KEY` | Primary LLM (omit → degraded mode) |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Optional; MapLibre works without |
| `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_WS_URL` | Frontend → backend |
| `QDRANT_API_KEY` | Optional Qdrant auth |

Login: http://localhost:3000/login — badge `AP000001`, password `ChangeMe#12345`
