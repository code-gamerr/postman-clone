# Arcflow — System Architecture

**Arcflow** is an original AI-native API development and collaboration platform.  
Primary accent: **Electric Violet** (`#7C5CFF`). Not a Postman clone.

---

## 1. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Clients (Web, Desktop shell)                    │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTPS / WSS
┌───────────────────────────────────▼─────────────────────────────────────┐
│  Next.js App (frontend/)                                                │
│  ┌─────────────┐ ┌──────────────┐ ┌────────────┐ ┌──────────────────┐   │
│  │ Marketing   │ │ Auth flows   │ │ /app shell │ │ /explore network │   │
│  └─────────────┘ └──────────────┘ └────────────┘ └──────────────────┘   │
│  TanStack Query · Zustand · shadcn/ui · Monaco · React Flow             │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ REST + WebSocket
┌───────────────────────────────────▼─────────────────────────────────────┐
│  NestJS API Gateway (server/)                                           │
│  ┌────────┐ ┌────────────┐ ┌──────────┐ ┌─────────┐ ┌────────────────┐  │
│  │ Auth   │ │ Workspace  │ │ Request  │ │ AI      │ │ Search         │  │
│  │ Module │ │ Module     │ │ Runner   │ │ Module  │ │ Module         │  │
│  └────────┘ └────────────┘ └──────────┘ └─────────┘ └────────────────┘  │
└───────┬───────────────┬────────────────┬──────────────┬─────────────────┘
        │               │                │              │
   PostgreSQL         Redis            BullMQ       Object Storage
   (Prisma)       (sessions/cache)   (jobs)         (S3-compatible)
```

### Service boundaries (NestJS modules)

| Module | Responsibility |
|--------|----------------|
| `auth` | JWT, OAuth, passkeys, 2FA, sessions |
| `users` | Profiles, preferences, API keys |
| `organizations` | Orgs, members, roles, SSO/SCIM hooks |
| `workspaces` | Workspaces, visibility, members |
| `collections` | Collections, folders, requests, examples |
| `environments` | Variables, secrets (encrypted) |
| `runner` | HTTP/GraphQL/WebSocket execution engine |
| `apis` | API registry, versions, deployments |
| `specifications` | OpenAPI/AsyncAPI/GraphQL files |
| `documentation` | Generated docs, publish |
| `mocks` | Mock servers, logs |
| `monitors` | Schedules, runs, alerts |
| `testing` | Test suites, runs, results |
| `flows` | Visual workflows (nodes/edges) |
| `collaboration` | Comments, presence, activity |
| `notifications` | In-app + email dispatch |
| `search` | Full-text search (Postgres FTS → ES later) |
| `ai` | Provider abstraction, conversations, tools |
| `billing` | Plans, usage, invoices |
| `audit` | Audit logs |
| `integrations` | GitHub, Slack, CI/CD connectors |
| `network` | Public API discovery, forks |

### Legacy compatibility

The existing Python FastAPI backend (`backend/`) remains during migration. New features target `server/`. The HTTP runner contract is preserved for the API client until NestJS runner is complete.

---

## 2. Frontend Folder Structure

```
frontend/src/
├── app/
│   ├── (marketing)/          # Landing, pricing, explore
│   │   ├── page.tsx
│   │   ├── pricing/
│   │   └── explore/
│   ├── (auth)/               # login, signup, forgot-password, etc.
│   │   ├── login/
│   │   ├── signup/
│   │   ├── forgot-password/
│   │   ├── reset-password/
│   │   └── verify-email/
│   ├── onboarding/
│   ├── app/                  # Authenticated shell
│   │   ├── layout.tsx
│   │   ├── home/
│   │   ├── client/
│   │   ├── collections/
│   │   ├── environments/
│   │   ├── apis/
│   │   ├── specifications/
│   │   ├── mocks/
│   │   ├── monitors/
│   │   ├── testing/
│   │   ├── flows/
│   │   ├── history/
│   │   ├── team/
│   │   └── workspaces/
│   ├── settings/
│   ├── organization/
│   └── teams/[slug]/
├── components/
│   ├── layout/               # AppShell, TopBar, NavRail, StatusBar
│   ├── navigation/           # MegaMenu, CommandPalette, Breadcrumbs
│   ├── workspace/            # Sidebar, tree, cards
│   ├── api-client/           # RequestBar, tabs, config panels
│   ├── request/              # Params, auth, headers, body, scripts
│   ├── response/             # Viewer, test results
│   ├── collections/
│   ├── apis/
│   ├── specifications/
│   ├── environments/
│   ├── monitors/
│   ├── mocks/
│   ├── flows/
│   ├── ai/                   # Assistant panel, diffs
│   ├── collaboration/        # Comments, presence
│   ├── search/
│   ├── settings/
│   ├── billing/
│   ├── marketing/            # Landing sections
│   └── shared/               # Button, Dialog, Toast, EmptyState
├── lib/
│   ├── api/                  # Typed API client
│   ├── design/               # tokens, themes
│   ├── hooks/
│   ├── stores/               # Zustand slices
│   └── utils/
├── types/
└── styles/
```

---

## 3. Backend Folder Structure

```
server/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── common/               # Guards, filters, pipes, decorators
│   ├── config/
│   └── modules/
│       ├── auth/
│       ├── users/
│       ├── organizations/
│       ├── workspaces/
│       ├── collections/
│       ├── environments/
│       ├── runner/
│       ├── apis/
│       ├── specifications/
│       ├── documentation/
│       ├── mocks/
│       ├── monitors/
│       ├── testing/
│       ├── flows/
│       ├── collaboration/
│       ├── notifications/
│       ├── search/
│       ├── ai/
│       ├── billing/
│       ├── audit/
│       ├── integrations/
│       └── network/
├── test/
├── Dockerfile
└── package.json
```

---

## 4. Database ER Model (core)

```mermaid
erDiagram
    User ||--o{ OrganizationMember : belongs
    Organization ||--o{ OrganizationMember : has
    Organization ||--o{ Workspace : owns
    Workspace ||--o{ WorkspaceMember : has
    User ||--o{ WorkspaceMember : joins
    Workspace ||--o{ Collection : contains
    Collection ||--o{ Folder : contains
    Folder ||--o{ Folder : nests
    Collection ||--o{ Request : contains
    Folder ||--o{ Request : contains
    Request ||--o{ RequestExample : has
    Workspace ||--o{ Environment : has
    Environment ||--o{ EnvironmentVariable : has
    Workspace ||--o{ Api : has
    Api ||--o{ ApiVersion : has
    ApiVersion ||--o{ Specification : has
    Workspace ||--o{ MockServer : has
    Workspace ||--o{ Monitor : has
    Workspace ||--o{ Flow : has
    User ||--o{ Session : has
    User ||--o{ AIConversation : has
    Organization ||--o{ Subscription : has
```

Full Prisma schema: `server/prisma/schema.prisma`

---

## 5. API Route Map (REST v1)

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/v1/auth/signup` | Register |
| POST | `/v1/auth/login` | Email/password login |
| POST | `/v1/auth/oauth/:provider` | OAuth |
| POST | `/v1/auth/refresh` | Refresh token |
| POST | `/v1/auth/logout` | Revoke session |
| GET | `/v1/users/me` | Current user |
| PATCH | `/v1/users/me` | Update profile |
| GET | `/v1/organizations` | List orgs |
| POST | `/v1/organizations` | Create org |
| GET | `/v1/workspaces` | List workspaces |
| POST | `/v1/workspaces` | Create workspace |
| GET | `/v1/workspaces/:id` | Workspace detail |
| GET | `/v1/collections` | List collections |
| POST | `/v1/collections` | Create collection |
| GET | `/v1/requests/:id` | Get request |
| PUT | `/v1/requests/:id` | Update request |
| POST | `/v1/runner/execute` | Execute HTTP request |
| GET | `/v1/history` | Request history |
| GET | `/v1/environments` | List environments |
| POST | `/v1/environments/:id/activate` | Set active env |
| GET | `/v1/apis` | List APIs |
| GET | `/v1/specifications` | List specs |
| POST | `/v1/mocks` | Create mock server |
| GET | `/v1/monitors` | List monitors |
| POST | `/v1/monitors/:id/run` | Run monitor |
| POST | `/v1/ai/chat` | AI chat (streaming) |
| GET | `/v1/search` | Global search |
| GET | `/v1/notifications` | Notifications |
| GET | `/v1/network/apis` | Public API network |

WebSocket: `wss://api/ws` — see §9.

---

## 6. Application Route Map

| Route | Page |
|-------|------|
| `/` | Landing |
| `/login` | Sign in |
| `/signup` | Sign up |
| `/forgot-password` | Forgot password |
| `/reset-password` | Reset password |
| `/verify-email` | Email verification |
| `/onboarding` | Onboarding wizard |
| `/app` | Redirect → `/app/home` |
| `/app/home` | Dashboard |
| `/app/client` | API Client |
| `/app/collections` | Collections |
| `/app/collections/:id` | Collection detail |
| `/app/environments` | Environments |
| `/app/apis` | APIs |
| `/app/apis/:id` | API detail |
| `/app/specifications` | Spec hub |
| `/app/mocks` | Mock servers |
| `/app/monitors` | Monitors |
| `/app/testing` | Testing center |
| `/app/flows` | Visual flows |
| `/app/history` | History |
| `/app/team` | Team |
| `/app/workspaces` | Workspaces |
| `/app/workspaces/:id` | Workspace overview |
| `/explore` | API Network |
| `/teams/:slug` | Public team profile |
| `/settings` | User settings |
| `/settings/billing` | Billing |
| `/organization/settings` | Org settings |
| `/organization/audit-logs` | Audit logs |
| `/integrations` | Integrations |

---

## 7. State Management

| Layer | Tool | Scope |
|-------|------|-------|
| Server state | TanStack Query | API data, caching, mutations |
| Client UI | Zustand | Theme, sidebar, tabs, panels, command palette |
| Forms | React Hook Form + Zod | Auth, settings, modals |
| URL state | Next.js searchParams | Filters, active tab |
| Real-time | WebSocket + Zustand | Presence, live updates |

### Zustand stores

- `useThemeStore` — light/dark/system
- `useShellStore` — rail collapse, panel sizes
- `useClientStore` — request tabs, active tab, unsaved state
- `useCommandStore` — command palette open, query
- `useNotificationStore` — unread count, dropdown
- `usePresenceStore` — workspace collaborators

---

## 8. Authentication Flow

```
Signup → Email verification (optional) → Onboarding → JWT pair issued
Login → Validate credentials → Issue access (15m) + refresh (7d) → HttpOnly cookie + memory access token
OAuth → Provider callback → Link/create user → Same token flow
Refresh → Validate refresh token → Rotate → New pair
Logout → Revoke session in Redis → Clear cookies
2FA → After password → TOTP challenge → Full session
```

Tokens: JWT (RS256). Refresh rotation stored in `Session` table + Redis denylist.

---

## 9. Authorization Model (RBAC)

```
Organization
  └── Roles: org_admin, billing_admin, member
Workspace
  └── Roles: workspace_admin, developer, viewer
Resource
  └── owner_id + workspace membership check
```

Guards: `JwtAuthGuard`, `OrgMemberGuard`, `WorkspaceRoleGuard`, `ResourceOwnerGuard`.

Permissions matrix stored in `Permission` + `Role` tables. Custom roles at org level.

---

## 10. WebSocket Event Architecture

Channel: `workspace:{id}`, `request:{id}`, `user:{id}`

| Event | Direction | Payload |
|-------|-----------|---------|
| `presence.join` | C→S | workspaceId |
| `presence.leave` | C→S | workspaceId |
| `presence.update` | S→C | users[], cursors |
| `collection.updated` | S→C | collectionId, patch |
| `request.updated` | S→C | requestId, patch |
| `comment.created` | S→C | threadId, comment |
| `notification.new` | S→C | notification |
| `monitor.alert` | S→C | monitorId, result |
| `test.completed` | S→C | runId, summary |

Reconnection with exponential backoff. Optimistic updates with server reconciliation.

---

## 11. Background Job Architecture (BullMQ)

| Queue | Jobs |
|-------|------|
| `runner` | Execute collection run, monitor run |
| `notifications` | Email, in-app dispatch |
| `ai` | Long AI generations, spec analysis |
| `search` | Index rebuild, embedding (future) |
| `billing` | Usage aggregation, invoice generation |
| `integrations` | Webhook delivery, Git sync |

Workers run as separate NestJS process (`server/src/worker.ts`).

---

## 12. Phased Implementation Plan

| Phase | Deliverables | Status |
|-------|--------------|--------|
| **1** | Design system, landing, auth shells, app shell, dashboard, workspaces | In progress |
| **2** | HTTP client, response viewer, history, collections, environments | Planned |
| **3** | APIs, specs, docs, mocks, monitors, testing | Planned |
| **4** | Team, comments, notifications, presence, search | Planned |
| **5** | AI assistant, generation, debugging, tests | Planned |
| **6** | API Network, public profiles, fork/publish | Planned |
| **7** | Billing, enterprise, SSO, SCIM, audit, integrations | Planned |

---

## 13. Local Development

```bash
docker compose up -d          # Postgres + Redis
cd server && npm install && npx prisma migrate dev && npm run seed
cd server && npm run start:dev
cd frontend && npm install && npm run dev
```

Environment templates: `server/.env.example`, `frontend/.env.example`
