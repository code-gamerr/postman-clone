# Postman Platform API

Full spec-compliant backend: Express + MongoDB + Redis + BullMQ + separate execution worker.

## Quick start

```bash
docker compose up -d mongo redis minio
cd api
cp .env.example .env
npm install
npm run generate:keys
npm run dev          # API :4100
npm run dev:worker   # Worker :4101
```

Or full stack: `docker compose up --build platform-api platform-worker`

## Implemented phases (1–16)

| Phase | Feature |
|-------|---------|
| 1 | Scaffold, Zod config, envelope, logging, Docker |
| 2 | Auth (register/verify/login/refresh/sessions) |
| 3 | Workspaces, RBAC, invites, audit log |
| 4 | Collections, folders, requests CRUD |
| 5 | Environments, globals, variable resolver |
| 6–8 | Execution engine (undici + SSRF), `/execute`, history, pm sandbox |
| 9 | Collection runner (sync/async via BullMQ) |
| 10 | Postman v2.1 import/export, cURL import/export |
| 11 | Mock servers (`/mock/:token/*`) |
| 12 | Monitors (BullMQ repeatable cron jobs) |
| 13 | Comments, versions, proposals, share links |
| 14 | Notifications, webhooks, search |
| 15 | Rate limiting, idempotency, `/docs`, `/metrics` |
| 16 | CI workflow (`.github/workflows/api-ci.yml`) |

## Key endpoints

- `POST /api/v1/execute` — run HTTP request (SSRF-protected)
- `GET /api/v1/history` — execution history
- `POST /api/v1/collections/:id/run` — collection runner
- `POST /api/v1/collections/import` — Postman v2.1 import
- `GET /api/v1/collections/:id/export?format=postman`
- `POST /mock/:token/*` — mock server (public)
- `GET /docs` — Swagger UI
- `GET /metrics` — Prometheus metrics

## Architecture

- **API server** (`src/index.ts`) — CRUD, auth, enqueues jobs
- **Worker** (`src/worker.ts`) — executes HTTP calls, collection runs
- **SSRF guard** (`src/execution/ssrf.ts`) — DNS resolve + IP deny list + pinning
- **Variable engine** (`src/modules/variables/variable-resolver.ts`)

## Production notes

- Use a real secrets manager (not plaintext `.env`) for JWT keys and `ENCRYPTION_MASTER_KEY`
- Scale API and worker independently based on queue depth
- `isolated-vm` sandbox can replace the current `pm` script runner for stronger isolation
