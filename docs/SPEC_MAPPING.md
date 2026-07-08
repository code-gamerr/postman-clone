# Arcflow ↔ API Platform Spec Mapping

**Product name:** Arcflow (original branding — electric violet `#7C5CFF`)  
**Category:** API testing & collaboration (Postman / Insomnia / Hoppscotch class)

This document maps the platform specification to the current codebase and roadmap.

---

## Spec pillar → Arcflow status

| Pillar | Status | Location |
|--------|--------|----------|
| Request Builder & Runner | **MVP** | `/client`, `server/src/modules/runner` |
| Collections & Workspaces | **Partial** | Legacy `backend/` + Prisma schema |
| Environments & Variables | **Partial** | Legacy API + `Environment` model |
| Automated Testing | Planned | Phase 2 — `af.test()` SDK |
| Mock Servers & Docs | Planned | Phase 3 |
| Team & Governance | Planned | Phase 4–7 |

---

## MVP roadmap (from spec §6)

### Done
- [x] Original brand, landing, auth shells, onboarding
- [x] App shell + dashboard (`/app/home`)
- [x] Request builder UI (method, URL, params, headers, body, auth)
- [x] **Monaco editor** for JSON body + scripts
- [x] **Pre-request & test scripts** with `af` SDK (sandboxed VM)
- [x] **Test Results** tab in response viewer
- [x] Response viewer (status, time, body, headers, tests)
- [x] Collections, environments, history (legacy FastAPI)
- [x] **NestJS Execution Engine** with SSRF protection + `{{variable}}` resolution
- [x] **Collection Runner** — `POST /v1/collections/run`
- [x] Draft persistence (localStorage)
- [x] Dual-backend: legacy CRUD + Arcflow runner

### Next (V1 remainder)
- [ ] Migrate collections CRUD to NestJS + Prisma
- [ ] Team invites & roles enforcement on API
- [ ] WebSocket presence per workspace

### V2+
- Mock servers, docs generator, realtime CRDT sync
- Monitors, SSO/SCIM, audit logs, billing, CLI

---

## Execution Engine

```
POST /v1/requests/execute
```

- Resolves environment variables (`{{key}}`)
- Builds auth headers (Bearer, Basic)
- **SSRF blocks:** localhost, RFC1918, link-local, metadata hosts
- 30s timeout default
- Enable in frontend: `NEXT_PUBLIC_USE_ARCFLOW_RUNNER=true`

Legacy runner remains at `POST /api/run` (Python) for history persistence until unified.

---

## Test SDK (planned — not Postman's)

```javascript
// Arcflow SDK — injected in script sandbox
af.test("status is 200", () => af.expect(af.response.status).toBe(200));
af.environment.set("token", af.response.json().access_token);
af.request.headers.set("Authorization", `Bearer ${token}`);
```

---

## Security checklist (spec §3.5)

| Requirement | Status |
|-------------|--------|
| Script sandbox (isolated-vm) | Planned |
| SSRF protection | **Done** in NestJS runner |
| Secret encryption at rest | Schema ready (`isSecret`); KMS TBD |
| Rate limiting (Redis) | Planned |
| RBAC on every mutation | Planned |
| Audit logging | Schema + module stub |

---

## Run both backends

```bash
# Terminal 1 — legacy CRUD + history
cd backend && uvicorn main:app --reload --port 8000

# Terminal 2 — Arcflow API + execution engine
cd server && npm run start:dev

# Terminal 3 — frontend
cd frontend && npm run dev
```

Set in `frontend/.env.local`:
```
NEXT_PUBLIC_LEGACY_API_URL=http://localhost:8000
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_USE_ARCFLOW_RUNNER=true
```
