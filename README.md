# Postman Clone — API Client Platform

A functional Postman clone built for the Scaler SDE Fullstack Assignment. Send real HTTP requests, organize collections, manage environments with variable substitution, and browse request history — all through a Postman-inspired workspace UI.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, TypeScript, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | SQLite (SQLAlchemy ORM) |
| HTTP Client | httpx (async) |

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js Frontend                      │
│  Workspace UI · Request Builder · Response Viewer        │
└────────────────────────┬────────────────────────────────┘
                         │ REST API
┌────────────────────────▼────────────────────────────────┐
│                   FastAPI Backend                        │
│  ┌──────────┐ ┌──────────────┐ ┌─────────────────────┐  │
│  │ CRUD API │ │ HTTP Runner  │ │ Variable Resolver   │  │
│  └────┬─────┘ └──────┬───────┘ └─────────────────────┘  │
│       │              │                                   │
│  ┌────▼──────────────▼────┐                              │
│  │      SQLite DB         │                              │
│  └────────────────────────┘                              │
└─────────────────────────────────────────────────────────┘
                         │ Outbound HTTP
                         ▼
                   External APIs
```

The backend acts as a **proxy/runner** — the frontend never makes cross-origin requests directly. All outbound HTTP traffic goes through `POST /api/run`, avoiding browser CORS limits.

## Database Schema

```
collections
├── id, name, description, created_at, updated_at
│
├── folders
│   ├── id, collection_id, parent_folder_id, name, sort_order
│   │
│   └── saved_requests (folder_id → folders.id)
│
└── saved_requests (folder_id nullable → root level)
    ├── id, collection_id, folder_id, name
    ├── method, url, headers (JSON), query_params (JSON)
    ├── body_type, body, auth_type, auth (JSON)
    └── created_at, updated_at

environments
├── id, name, is_active, created_at
└── environment_variables
    └── id, environment_id, key, value, enabled

history
└── id, method, url, headers, query_params, body_type, body
    auth_type, auth, response_status, response_headers
    response_body, response_time_ms, response_size, error, created_at
```

## Setup

### Prerequisites

- Node.js 18+
- Python 3.10+

### Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API docs available at http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 — redirects to the Postman-style workspace at `/workspace`.

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/collections` | List all collections with folders and requests |
| POST | `/api/collections` | Create collection |
| PUT | `/api/collections/{id}` | Update collection |
| DELETE | `/api/collections/{id}` | Delete collection |
| POST | `/api/collections/{id}/folders` | Create folder |
| PUT | `/api/collections/folders/{id}` | Rename folder |
| DELETE | `/api/collections/folders/{id}` | Delete folder |
| POST | `/api/collections/{id}/requests` | Save request to collection |
| PUT | `/api/collections/requests/{id}` | Update saved request |
| DELETE | `/api/collections/requests/{id}` | Delete saved request |
| GET | `/api/environments` | List environments |
| POST | `/api/environments/{id}/activate` | Set active environment |
| GET | `/api/history` | List request history |
| POST | `/api/run` | Execute HTTP request (proxy runner) |

## Features

- **Workspace layout** — sidebar (Collections / History), tabbed requests, environment selector
- **Request builder** — method, URL, params, headers, body (raw/form-data/urlencoded), auth (None/Bearer/Basic)
- **Real HTTP runner** — sends actual requests, shows status/time/size, pretty JSON response
- **Collections CRUD** — create, rename, delete collections; save/edit/delete requests; folder nesting; import/export Postman Collection v2 JSON
- **Environments** — `{{variable}}` substitution in URL, headers, and body at send time
- **History** — auto-recorded requests, searchable, re-openable, per-entry delete
- **Bonus** — cURL code snippets, Ctrl+Enter to send, dark Postman-style UI, optional pre-request/test scripts (NestJS runner)

## Seed Data

On first startup, the database is seeded with:

- **Development** environment (`base_url` → jsonplaceholder.typicode.com, `api_key`)
- **Production** environment (`base_url` → httpbin.org)
- Sample collections: JSONPlaceholder API, HTTPBin Tests
- Sample history entries

## Assumptions

- Single default user (no real authentication)
- Team workspaces, mock servers, monitors shown as settings placeholder
- Request timeout: 30 seconds
- Variable syntax: `{{variable_name}}`

## Deployment

### Live (Azure)

| Service | URL |
|---------|-----|
| **App (workspace)** | https://postman-web-arnav0708.azurewebsites.net/workspace |
| **API (FastAPI)** | https://postman-api-arnav0708.azurewebsites.net |
| **API docs** | https://postman-api-arnav0708.azurewebsites.net/docs |
| **Health** | https://postman-api-arnav0708.azurewebsites.net/api/health |

Azure resource group: `postman-clone-rg` (Central India, B1 Linux plan).

### Local / other hosts

- **Frontend**: Deploy to Vercel (set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_LEGACY_API_URL` to your FastAPI backend URL)
- **Backend**: Deploy to Railway/Render (run `uvicorn main:app --host 0.0.0.0 --port $PORT`)

## License

Built for educational purposes as part of the Scaler SDE Fullstack Assignment.
