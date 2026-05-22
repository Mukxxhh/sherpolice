# SHER — SherPolice monorepo

3D-first command intelligence platform for Andhra Pradesh Police (master spec in repo docs / your Cursor prompt).

## Prerequisites

- Docker Engine 24+ and Docker Compose v2
- Copy `.env.example` → `.env` and set strong passwords + secrets

## Run the full stack

From the repository root (`SherPolice/`):

```bash
docker compose -f infrastructure/docker/docker-compose.yml --env-file .env up --build
```

- **Frontend:** http://localhost:3000  
- **API:** http://localhost:8000/docs  
- **Nginx:** http://localhost (proxies `/` → Next, `/api/` → FastAPI)  
- **MinIO console:** http://localhost:9001  
- **Qdrant:** http://localhost:6333/dashboard  

### Ollama models (manual, first run)

```bash
docker exec -it sher-ollama ollama pull qwen2.5:14b
docker exec -it sher-ollama ollama pull nomic-embed-text
```

## Layout

| Path | Purpose |
|------|---------|
| `STATUS.md` | Honest scope: shipped vs remaining master-spec work |
| `backend/` | FastAPI + SQLAlchemy + auth/cases/law/stations + module stubs |
| `frontend/` | Next.js 15 — login, dashboard, case placeholder |
| `workers/` | OCR / Whisper Redis heartbeat stubs (real ARQ later) |
| `infrastructure/docker/` | Compose, Nginx, TLS cert placeholders |
| `playbooks/` | Tier-3 JSON checklists (expand per spec) |
| `GAP_ANALYSIS.md` | Prompt vs implementation gaps |

## Quick start

1. Copy `.env.example` → `.env`. Use **`postgresql+psycopg_async://`** in `DATABASE_URL` (see example).
2. `docker compose -f infrastructure/docker/docker-compose.yml --env-file .env up --build`
3. Bootstrap dev org + SHO user: `curl -X POST http://localhost:8000/api/v1/auth/bootstrap`
4. Open http://localhost:3000/login — badge defaults to `AP000001` unless `BOOTSTRAP_BADGE` is set; password defaults to `ChangeMe#12345` unless `BOOTSTRAP_PASSWORD` is set.

## Database migrations (Phase 1)

Backend Docker image runs `alembic upgrade head` before uvicorn. Locally:

```powershell
cd backend
$env:DATABASE_URL="postgresql+psycopg_async://sher_admin:YOUR_PASSWORD@localhost:5432/sher_police"
alembic upgrade head
```

RLS policies apply on `cases`, `documents`, `tasks`, `gd_entries` using per-request session variables (`app.station_id`, `app.rank_level`).

## Next engineering passes

Full Section 4/17 schema extensions, MinIO document pipeline, ARQ workers, Qdrant RAG, WebSockets, Mapbox, R3F 3D modules.
