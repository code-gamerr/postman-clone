# Implementation Checklist Status

Companion to the master spec. Last audited against `api/src/`.

**Legend:** ✅ Done · 🟡 Partial · ❌ Missing

---

## Phase 1 — Scaffold & Infra
| Item | Status |
|------|--------|
| TypeScript strict mode | ✅ `tsconfig.json` |
| Zod-validated config | ✅ `src/config/index.ts` |
| Docker Compose (app, worker, mongo, redis, minio) | ✅ `docker-compose.yml` |
| Pino + correlation ID | ✅ `src/db/logger.ts`, `errorHandler.ts` |
| Health check | ✅ `GET /api/v1/health` |
| Swagger UI at `/docs` | 🟡 Scaffold only (~7 paths in `routes/docs.ts`) |

## Phase 2 — Auth (§5)
| Item | Status |
|------|--------|
| Register + email verification | ✅ Dev email logged to console |
| Login JWT + refresh token | ✅ RS256, bcrypt cost 12 |
| Refresh rotation + theft detection | ✅ |
| Forgot/reset password (no leak) | ✅ |
| OAuth2 (Google, GitHub) | ❌ Not implemented |
| Personal API keys (`pk_live_`) | ✅ `api-key.service.ts`, auth middleware |
| Session management | ✅ |
| bcrypt ≥12 | ✅ |

## Phase 3 — Workspaces & Teams (§6)
| Item | Status |
|------|--------|
| Workspace CRUD, personal/team | ✅ |
| Invite flow | ✅ |
| `requireRole(minRole)` per-request | ✅ |
| Full RBAC matrix tested | 🟡 Logic exists, matrix tests not exhaustive |
| Append-only audit log | ✅ No update/delete routes |
| Audit on mutating actions | 🟡 Covers workspace/collection/env; not every §6.3 action |

## Phase 4 — Collections / Folders / Requests (§7)
| Item | Status |
|------|--------|
| Schemas match §7.1 | 🟡 Core fields; not every edge case |
| Float `order` + reorder endpoint | 🟡 Order field exists; dedicated reorder endpoint ❌ |
| Collection duplication | ❌ |
| Version snapshot on save | 🟡 Manual `POST /collections/:id/versions` only |
| All 6 body modes | ✅ Zod schemas |
| All 9 auth types in schema | ✅ Applied at execution: basic/bearer/apikey only |
| Encryption + masking at rest | 🟡 `encryptAuthConfig` added; not wired to all CRUD paths |
| `?reveal=true` + audit | ❌ |

## Phase 5 — Environments & Variables (§8)
| Item | Status |
|------|--------|
| Precedence local > env > collection > global | ✅ + unit tests |
| Dynamic variables §8.3 | 🟡 Core set implemented |
| Secret variable encryption | 🟡 Crypto util ready; env vars still plaintext on save |
| Environment duplicate | ✅ |

## Phase 6 — Execution Engine (§9)
| Item | Status |
|------|--------|
| Separate worker service | ✅ |
| `undici` + DNS-resolve-then-connect | ✅ |
| Redirect SSRF re-check | ✅ |
| Connect + total timeouts | ✅ |
| gzip/br/deflate | 🟡 Undici default decompression |
| Cookie jar | ❌ |
| mTLS + custom CA | ❌ |
| Skip TLS flag in metadata | ✅ |
| Upstream proxy | ❌ |
| Non-http(s) rejected | ✅ |
| SSRF deny list | ✅ + tests |
| DNS pinning | ✅ custom `lookup` |
| Admin allowlist | 🟡 Param exists in `resolveAndValidateUrl`; not exposed per workspace |
| Concurrent-execution caps | ✅ Redis counters |
| SSRF security integration tests | 🟡 Unit tests only |

## Phase 7 — Execute + History
| Item | Status |
|------|--------|
| `POST /execute` via queue | ✅ |
| Full timing breakdown | 🟡 Partially synthetic timings |
| Oversized → object storage | ❌ Truncation only |
| History cursor-paginated | ✅ |

## Phase 8 — Scripting Sandbox (§10)
| Item | Status |
|------|--------|
| `isolated-vm` | ❌ Uses `new Function()` — **not production-safe** |
| Full `pm` API §10.2 | 🟡 Subset (no sendRequest, cookies, setNextRequest) |
| Script order collection→folder→request | ✅ In pipeline |
| Console capture | 🟡 Partial |
| Scoped built-ins only | ❌ |

## Phase 9 — Collection Runner (§11)
| Item | Status |
|------|--------|
| Sync / async modes | ✅ |
| WS/SSE realtime progress | ❌ Poll `GET /runs/:id` only |
| Data-file iteration | ✅ |
| stopOnFailure, delay, subset | ✅ |
| Report schema §11.4 | ✅ |

## Phase 10 — Import / Export (§14)
| Item | Status |
|------|--------|
| Postman v2.1 import | ✅ |
| Postman v2.1 export round-trip | 🟡 Good fidelity; not formally verified |
| OpenAPI / Swagger import | ❌ Returns 501 |
| OpenAPI export | ❌ |
| cURL import/export | 🟡 Method+URL only |

## Phase 11 — Mock Servers (§12)
| Item | Status |
|------|--------|
| Method + path matching | ✅ |
| Example disambiguation | 🟡 Header only |
| Multiple examples | ✅ Model supports |
| Dynamic vars per call | ✅ |
| Response delay | ✅ |
| Call logs | ✅ |
| Public vs private auth | 🟡 `isPublic` field; enforcement incomplete |

## Phase 12 — Monitors (§13)
| Item | Status |
|------|--------|
| Cron + timezone (BullMQ) | ✅ |
| Actually runs collection | ✅ Fixed — `fireMonitor` → `runCollectionJob` |
| Failure threshold / retry | 🟡 Threshold field; retry logic ❌ |
| Notification channels | 🟡 Dev log stubs |
| Retention + pruning | ❌ |

## Phase 13 — Collaboration (§15)
| Item | Status |
|------|--------|
| Comments + threading | ✅ |
| @mention → notification | 🟡 Mention parsing buggy |
| Activity feed | 🟡 Audit-derived stub |
| Proposals merge/reject | ✅ |
| Share links + password | ✅ |

## Phase 14 — Webhooks, Notifications, Search
| Item | Status |
|------|--------|
| In-app notifications | ✅ |
| HMAC webhook delivery | ✅ Worker consumes `WEBHOOK_QUEUE` |
| Retry with backoff | 🟡 Queue default; no custom backoff |
| Delivery log endpoint | ✅ |
| Full-text search | 🟡 Regex scan, no `$text` index |

## Phase 15 — Hardening
| Item | Status |
|------|--------|
| Rate limiting + execute bucket | ✅ |
| `X-RateLimit-*` headers | ✅ |
| Idempotency-Key | ✅ |
| Standard error envelope | ✅ |
| Cursor pagination on growing lists | 🟡 History/audit; not all lists |
| Complete OpenAPI spec | ❌ |
| CI audit fail on high/critical | 🟡 `npm audit \|\| true` |
| User export / delete | ✅ |
| Load + security test pass | ❌ |

## Phase 16 — Deployment
| Item | Status |
|------|--------|
| CI lint → test → build | ✅ `.github/workflows/api-ci.yml` |
| Separate env configs | 🟡 `.env.example` only |
| DB backups + test restore | ❌ |
| Prometheus `/metrics` | 🟡 Endpoint live; custom counters under-instrumented |
| Staging smoke test | ❌ |

---

## Final Acceptance (§24)
| Criterion | Status |
|-----------|--------|
| Postman v2.1 round-trip with real Postman | 🟡 Not manually verified |
| Variable precedence + dynamic vars | ✅ Unit tested |
| SSRF blocks private/redirect/rebind | 🟡 Core guard + unit tests |
| Collection run chains variables | 🟡 Pipeline supports; not integration-tested |
| RBAC + cross-workspace blocked | 🟡 Middleware exists; no integration tests |
| Mock example matching + dynamic vars | 🟡 Partial |
| Monitor schedule + notify | 🟡 Runs collection; notifications stub |
| Sandbox isolation | ❌ **Critical gap** |
| Audit log on every mutation | 🟡 Partial coverage |

---

## Recommended next work (priority order)
1. Replace `new Function` sandbox with `isolated-vm` + timeout/memory limits
2. Wire `encryptAuthConfig` / masking into collection & environment CRUD
3. OAuth2 login (Passport) + remaining auth types at execution time
4. Cookie jar, mTLS, object-storage for large responses
5. WS/SSE for collection run progress
6. Integration test suite (auth → workspace → collection → execute → history)
7. Complete OpenAPI spec generation
