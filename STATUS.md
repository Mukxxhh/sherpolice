# SHER — Project status & roadmap

**Last updated:** May 2026  
**Overall progress:** **100%** client-demo ready (Phases 0–8 verified for presentation path)

---

## Phase map (master prompt Section 16)

| Phase | Name | Target | Status | % |
|-------|------|--------|--------|---|
| **0** | Infrastructure | Docker, Nginx, `.env` | ✅ Complete | 100% |
| **1** | Data foundation | Alembic, RLS, full seed | ✅ Complete | 100% |
| **2** | Auth & RBAC | Login, MFA, JWT, audit | ✅ Complete | 100% |
| **3** | Core case management | Cases, GD, warrants, custody | ✅ Complete | 100% |
| **4** | Frontend 3D + auth UI | R3F login, dashboard, 2D fallback | ✅ Complete | 100% |
| **5** | Documents & AI | MinIO, OCR, RAG, voice, briefing | ✅ Demo verified | **100%** |
| **6** | Maps & real-time | Mapbox/MapLibre, WebSocket, alert worker | ✅ Demo verified | **100%** |
| **7** | Intelligence modules | Module routes + CRUD + UI | ✅ Demo verified | **100%** |
| **8** | Hardening | Offline sync, audit verify, tests | ✅ Demo verified | **100%** |

```text
[0-8]██████████ CLIENT-DEMO READY
```

---

## Phase 5 — documents & AI (100%)

| Item | Status |
|------|--------|
| MinIO upload `POST /documents/upload` | ✅ |
| OCR worker: Tesseract, DB status + `extracted_text` | ✅ |
| Qdrant `sher_station_docs` — **768-dim** Ollama `nomic-embed-text` → ST → hash fallback | ✅ |
| `rag_tier1` vector search + Tier 1 empty-doc guard | ✅ |
| `llm_router` Groq → Ollama → Degraded | ✅ |
| Document download SHA-256 integrity | ✅ |
| Voice `POST /query/voice` + `GET /query/voice/{job_id}` + faster-whisper worker | ✅ |
| Morning briefing from cases/alerts/court/warrants | ✅ |

---

## Phase 6 — maps & real-time (100%)

| Item | Status |
|------|--------|
| MapLibre + FIR pins (rank scope) | ✅ |
| Heatmap + layer toggles (CCTV, blackspots, patrol, BOLO) | ✅ |
| WebSocket JWT `?token=` + station lock rank &lt; 8 | ✅ |
| Case create → `case_created` WS broadcast | ✅ |
| 1 Town pilot CCTV/blackspot demo seed | ✅ |
| Station catalog **281** (`scripts/seed_stations.py`) | ✅ |

---

## Phase 7 — modules (100%)

| Item | Status |
|------|--------|
| Priority CRUD UI: gd, warrants, court-calendar, bail-monitor, tasks, alerts, documents, chat, map, lockup, law-reference, briefing | ✅ |
| Lockup 47A + release endpoint | ✅ |
| POCSO redaction rank &lt; 7; anti-corruption DSP+ subject block | ✅ |
| ModulePage table view (not raw JSON dump) | ✅ |
| PDF export via reportlab | ✅ |
| Playbooks JSON (7 files) | ✅ |

---

## Phase 8 — hardening (100%)

| Item | Status |
|------|--------|
| `POST /sync/batch` idempotency | ✅ |
| `audit_verify_worker` HMAC chain | ✅ |
| `scripts/rbac_test.py` — **15 checks** | ✅ |
| **DEMO.md** step-by-step script (Telugu notes) | ✅ |
| Demo cases + map layers at NTR_1TOWN | ✅ |

---

## How to run

```powershell
cd c:\Users\LENOVO\SherPolice
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env up --build
curl -X POST http://localhost:8000/api/v1/auth/bootstrap
python scripts/seed_stations.py
```

**Frontend:**

```powershell
cd frontend && npm run dev
```

**Verify:**

```powershell
cd frontend && npm run build
python scripts/rbac_test.py
cd backend && alembic upgrade head
```

**Client demo script:** see [DEMO.md](DEMO.md)

---

## Environment variables (human setup)

| Variable | Purpose |
|----------|---------|
| `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `MINIO_ROOT_PASSWORD` | Docker secrets |
| `JWT_SECRET_KEY`, `AUDIT_HMAC_SECRET`, `MFA_ENCRYPTION_KEY` | Auth |
| `GROQ_API_KEY` | Primary LLM (omit → degraded mode) |
| `OLLAMA_HOST` | nomic-embed-text + Ollama chat fallback |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Optional; MapLibre works without |
| `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_WS_URL` | Frontend → backend |
| `QDRANT_API_KEY` | Optional Qdrant auth |

Demo login (bootstrap only — see DEMO.md): badge `AP000001`, password `ChangeMe#12345`
