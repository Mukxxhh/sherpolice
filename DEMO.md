# SHER — Andhra Pradesh Police client demo script

**Path:** `c:\Users\LENOVO\SherPolice\DEMO.md`

Use this script for a live presentation to AP Police leadership. Each step is end-to-end (not stubs) when Docker stack is up and keys below are set.

---

## Before the demo (15 minutes)

### 1. Start stack

```powershell
cd c:\Users\LENOVO\SherPolice
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env up --build -d
cd backend
alembic upgrade head
```

### 2. Bootstrap org + demo data

```powershell
curl -X POST http://localhost:8000/api/v1/auth/bootstrap
python ..\scripts\seed_stations.py
```

### 3. Environment keys (set in `.env`, never commit secrets)

| Variable | Required for | If missing |
|----------|----------------|------------|
| `GROQ_API_KEY` | Full AI chat / briefing LLM | Degraded banner on dashboard; rule-based AI still works |
| `OLLAMA_HOST` | nomic-embed-text embeddings | Hash-fallback embeddings (RAG still runs) |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Mapbox tiles | MapLibre OSM fallback (demo OK) |
| `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `MINIO_ROOT_PASSWORD` | All services | Stack won't start |
| `JWT_SECRET_KEY`, `AUDIT_HMAC_SECRET` | Auth / audit | Bootstrap/login fails |

### 4. Demo login (bootstrap default)

| Field | Value |
|-------|--------|
| URL | http://localhost:3000/login |
| Badge | `AP000001` |
| Password | `ChangeMe#12345` |
| Station | Vijayawada **1 Town** (NTR_1TOWN) |

> Change password after first login in production. Do not commit real credentials.

### 5. Frontend

```powershell
cd frontend
npm run dev
```

Verify: `npm run build` passes; `python scripts/rbac_test.py` prints OK (15 checks).

---

## Demo flow (~25 minutes)

### Step 1 — Login & 3D dashboard (2 min)

1. Open login — 3D scene loads (or **2D Mode** on low-end laptop).
2. Sign in with badge above.
3. **Expect:** Command dashboard, priority queue with 5 DEMO cases, degraded banner **only** if Groq key missing.

**Telugu note:** లాగిన్ అయిన తర్వాత డాష్‌బోర్డ్‌లో ప్రాధాన్యత కేసులు కనిపిస్తాయి.

### Step 2 — Onboarding / assistant name (1 min)

1. If prompted, set assistant name (e.g. `సహాయకుడు` or `VIJAY`).
2. Open **Settings** — name appears on chat & briefing.

**Rule:** Name is never hardcoded in code — always user/station setting.

### Step 3 — New FIR / case (3 min)

1. **+ Register FIR / Case**
2. Set **incident date** before 1 Jul 2024 → IPC; on/after → BNS.
3. Tick **POCSO** on one test case → priority queue shows override.
4. **Expect:** FIR acknowledgment created; alert for high/POCSO; WebSocket event on dashboard (open two tabs).

### Step 4 — GD entry (2 min)

1. **GD** → add complaint entry.
2. Link to case ID from step 3 if UI supports case picker (or note case ID in summary).

### Step 5 — Documents → OCR → RAG (4 min)

1. **Documents** → upload a scanned FIR image/PDF.
2. Wait for status `completed` (OCR worker + Tesseract).
3. **AI Chat** → Tier **CASE_FACT** → ask about uploaded content.
4. With no documents: Tier 1 must say **not in station documents**.

### Step 6 — AI tiers (3 min)

| Tier | Use | Demo question |
|------|-----|----------------|
| CASE_FACT | Station docs only | "What does the uploaded FIR say?" |
| SECTION_LOOKUP | Law DB | "theft section" |
| PROTOCOL_CHECKLIST | Playbooks JSON | "POCSO videography steps" |

Footer: **Advisory only — IO/SHO is legally responsible.**

### Step 7 — Map (3 min)

1. **Map** — FIR pins from DEMO cases (Vijayawada).
2. Toggle layers: **CCTV**, **blackspots**, heatmap.
3. Rank &lt; 8: map locked to station (JWT).

### Step 8 — Lock-up 47A (2 min)

1. **Lock-up** → add detainee → show **47A rights** banner.
2. **Release** detainee.

### Step 9 — POCSO & anti-corruption (2 min)

1. **POCSO** — victim fields redacted for PC/SI; visible for Inspector+.
2. Log in as DSP+ (or explain rank gate) — **Anti-corruption** hidden from subject officer on own badge.

### Step 10 — Law reference & briefing (2 min)

1. **Law reference** — search `379`, filter BNS/IPC.
2. **Morning briefing** — real counts from DB + LLM narrative.

### Step 11 — Offline sync (2 min)

1. DevTools → Offline.
2. Queue GD or case from UI (offline queue).
3. Back online → sync batch applies idempotently.

### Step 12 — Settings & health (1 min)

1. FPS / 3D↔2D toggle.
2. Health: Groq, Ollama, Qdrant status.

---

## What the police client will see

- Production-style **FastAPI + Next.js** command center with AP station hierarchy (281-station catalog; NTR/Krishna/Guntur named).
- **Dual law** IPC/BNS by incident date; POCSO priority override.
- **Station-scoped** map, documents, RAG (no informer in AI).
- **Real OCR** pipeline (MinIO → worker → DB → Qdrant embed).
- **Advisory AI** with three tiers and degraded mode transparency.
- **Lock-up** with BNSS 47A banner; warrants, court calendar, tasks, alerts as live CRUD.
- **WebSocket** live case notifications on dashboard.

---

## Phase completion (this build)

| Phase | % | Notes |
|-------|---|--------|
| 0–4 | 100% | Infra, data, auth, cases, 3D UI |
| 5 | 100% | Ollama nomic embed + fallback; OCR; voice queue + poll; briefing |
| 6 | 100% | Map layers seeded 1 Town; WS broadcast; alerts |
| 7 | 100% | Priority modules dedicated UI; ModulePage tables |
| 8 | 100% | rbac_test 15 checks; DEMO.md; demo seed; sync |

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Empty priority queue | Re-run bootstrap; check DEMO FIRs seeded |
| OCR stuck on processing | `docker logs` OCR worker; check MinIO |
| AI always degraded | Add `GROQ_API_KEY` to `.env`, restart API |
| Map blank | MapLibre fallback needs network for tiles |
| rbac_test fail | `pip install -r backend/requirements.txt` from repo root |

---

## Post-demo

- Rotate `ChangeMe#12345` password.
- Add production `GROQ_API_KEY`, SMS gateway for FIR ack SMS flag.
- Run `python scripts/seed_stations.py` on staging DB for full 281 stations.
