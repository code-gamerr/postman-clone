# Secure API Client Platform

A production-ready Postman-style API client with comprehensive security features. Send HTTP requests, organize collections, manage environments with variable substitution, and browse request history — all through a secure, Postman-inspired workspace UI.

## 🔒 Security Features

This application implements industry-standard security measures to prevent common web vulnerabilities:

### SSRF Protection
- **Private IP blocking**: Prevents requests to private networks (RFC 1918), loopback addresses, and link-local addresses
- **Metadata endpoint blocking**: Blocks AWS, GCP, Azure, and Oracle Cloud metadata endpoints (169.254.169.254, etc.)
- **DNS resolution validation**: Validates IPs after DNS resolution to prevent DNS rebinding attacks
- **Redirect validation**: Validates all redirect targets, not just the initial URL
- **Configurable allowlist**: Optional domain allowlist for stricter control
- **Size and timeout limits**: Configurable maximum response size and request timeout

### CORS Configuration
- **Restricted origins**: Wildcard CORS removed; uses environment-configured allowed origins
- **Credential support**: Secure cross-origin requests with credentials

### Safe Response Rendering
- **HTML escaping**: All response content is properly escaped before rendering
- **JSON syntax highlighting**: Safe syntax highlighting without XSS vulnerabilities

### Dependency Management
- **Regular updates**: Dependencies kept up to date with security patches
- **Vulnerability scanning**: Automated scanning with Bandit and Safety
- **Secret detection**: Gitleaks integration to prevent credential leaks

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, TypeScript, Tailwind CSS |
| Backend | Python 3.12, FastAPI |
| Database | SQLite (SQLAlchemy ORM) |
| HTTP Client | httpx (async) with SSRF protection |
| Testing | pytest, pytest-asyncio |
| Security | Bandit, Safety, Gitleaks |

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js Frontend                      │
│  Workspace UI · Request Builder · Response Viewer        │
└────────────────────────┬────────────────────────────────┘
                         │ REST API (CORS-protected)
┌────────────────────────▼────────────────────────────────┐
│                   FastAPI Backend                        │
│  ┌──────────┐ ┌──────────────┐ ┌─────────────────────┐  │
│  │ CRUD API │ │ SSRF Guard   │ │ Variable Resolver   │  │
│  └────┬─────┘ └──────┬───────┘ └─────────────────────┘  │
│       │              │                                   │
│  ┌────▼──────────────▼────┐                              │
│  │      SQLite DB         │                              │
│  └────────────────────────┘                              │
└─────────────────────────────────────────────────────────┘
                         │ Outbound HTTP (SSRF-protected)
                         ▼
              External APIs (validated)
```

The backend acts as a **secured proxy/runner** with comprehensive SSRF protection and input validation.

## Setup

### Prerequisites

- Python 3.12+
- Node.js 20+
- Docker (optional)

### Quick Start with Docker

```bash
# Build and run
docker build -t api-client .
docker run -p 8000:8000 \
  -e CORS_ORIGINS="http://localhost:3000" \
  api-client
```

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment (optional)
cp .env.example .env
# Edit .env with your settings

# Run development server
uvicorn main:app --reload --port 8000
```

API docs available at http://localhost:8000/docs

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure API endpoint
# Create .env.local:
echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local

# Run development server
npm run dev
```

Open http://localhost:3000

## Configuration

### Environment Variables

Create a `.env` file in the backend directory (see `.env.example`):

```bash
# CORS Origins (comma-separated)
CORS_ORIGINS=http://localhost:3000,https://your-frontend.com

# SSRF Protection
SSRF_ALLOWED_DOMAINS=  # Empty = allow all public, or specify: example.com,api.test.com
SSRF_MAX_SIZE_BYTES=10485760  # 10MB
SSRF_TIMEOUT_SECONDS=30.0

# Database
DATABASE_URL=sqlite:///./app.db

# Debug
DEBUG=false
```

### SSRF Allowlist Configuration

For maximum security in production, configure an explicit allowlist:

```bash
SSRF_ALLOWED_DOMAINS=httpbin.org,jsonplaceholder.typicode.com,api.example.com
```

Leave empty to allow all public domains (private IPs still blocked).

## Testing

### Backend Tests

```bash
cd backend

# Run all tests
pytest

# Run with coverage
pytest --cov=. --cov-report=html

# Run only SSRF tests
pytest test_ssrf_guard.py -v

# Run security scan
bandit -r . -f txt

# Check for vulnerable dependencies
safety check
```

### Frontend Tests

```bash
cd frontend

# Type check
npx tsc --noEmit

# Lint
npm run lint

# Build test
npm run build
```

## API Overview

### Core Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/run` | Execute HTTP request (SSRF-protected) |
| GET | `/api/collections` | List all collections |
| POST | `/api/collections` | Create collection |
| GET | `/api/environments` | List environments |
| GET | `/api/history` | List request history |

See full API documentation at `/docs` when running the backend.

## Features

### Core Features
- **Request builder** — Method, URL, params, headers, body (raw/form-data/urlencoded), auth (None/Bearer/Basic)
- **Real HTTP runner** — Sends actual requests with SSRF protection, shows status/time/size
- **Collections** — Create, organize, and save requests in nested folder structures
- **Environments** — `{{variable}}` substitution in URL, headers, and body
- **History** — Auto-recorded requests, searchable, re-openable
- **Code snippets** — Export requests as cURL

### Security Features
- **SSRF protection** — Comprehensive blocking of private networks and metadata endpoints
- **CORS restrictions** — Configurable allowed origins
- **Input validation** — All inputs validated and sanitized
- **Safe rendering** — XSS prevention in response display
- **Secret scanning** — Automated checks for exposed credentials
- **Dependency scanning** — Regular security audits of dependencies

### Advanced Features
- **Pre-request scripts** — JavaScript execution before sending requests (sandboxed with QuickJS)
- **Test scripts** — Automated response validation
- **Variable resolution** — Environment variable interpolation
- **Request timeout** — Configurable per-request timeouts
- **Size limits** — Configurable maximum response sizes

## CI/CD

The project includes GitHub Actions workflows for:

- **Backend tests** — pytest with coverage reporting
- **Security scanning** — Bandit (SAST), Safety (dependency vulnerabilities), Gitleaks (secrets)
- **Frontend build** — Type checking and build validation
- **Docker build** — Container image validation

## Database Schema

```
collections
├── id, name, description, created_at, updated_at
├── folders (nested hierarchy)
└── saved_requests

environments
├── id, name, is_active, created_at
└── environment_variables

history
└── request and response data with timestamps
```

## Security Best Practices

### For Developers

1. **Keep dependencies updated**: Run `pip list --outdated` and `npm outdated` regularly
2. **Review security reports**: Check GitHub Security tab for vulnerability alerts
3. **Validate inputs**: All user inputs must be validated before processing
4. **Audit logs**: Monitor request history for suspicious patterns
5. **Environment variables**: Never commit secrets; use environment variables

### For Deployment

1. **Configure CORS**: Set specific allowed origins, never use wildcard in production
2. **Enable SSRF allowlist**: In production, specify exactly which domains can be accessed
3. **Use HTTPS**: Always serve over HTTPS in production
4. **Set timeouts**: Configure appropriate timeout values for your use case
5. **Monitor logs**: Set up logging and monitoring for security events
6. **Database security**: Use PostgreSQL/MySQL in production, not SQLite
7. **Container security**: Run as non-root user (already configured in Dockerfile)

## Development

### Project Structure

```
├── backend/
│   ├── main.py              # FastAPI application
│   ├── config.py            # Configuration management
│   ├── ssrf_guard.py        # SSRF protection module
│   ├── routers/
│   │   ├── runner.py        # Request execution endpoint
│   │   ├── collections.py   # Collections CRUD
│   │   ├── environments.py  # Environment management
│   │   └── history.py       # Request history
│   ├── test_ssrf_guard.py   # SSRF protection tests
│   ├── test_runner.py       # Integration tests
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── lib/            # Utilities and API client
│   │   └── app/            # Next.js pages
│   └── package.json        # Node.js dependencies
├── Dockerfile              # Production container
├── .github/workflows/      # CI/CD pipelines
└── README.md              # This file
```

### Adding New Features

1. **Backend**: Add routes in `routers/`, implement SSRF validation for external requests
2. **Frontend**: Add components in `components/`, use the API client from `lib/api.ts`
3. **Tests**: Add tests in `test_*.py` files, ensure SSRF protection is tested
4. **Documentation**: Update README.md and OpenAPI docs

## Troubleshooting

### SSRF Protection Blocking Legitimate Requests

If you need to access a specific domain that's being blocked:

1. Add it to the allowlist in `.env`:
   ```
   SSRF_ALLOWED_DOMAINS=your-api.com,another-api.com
   ```

2. Restart the backend server

### CORS Errors

Ensure your frontend origin is in the CORS_ORIGINS list:

```bash
CORS_ORIGINS=http://localhost:3000,https://your-frontend.com
```

### Tests Failing

```bash
# Update dependencies
cd backend && pip install -r requirements.txt

# Run tests with verbose output
pytest -vv

# Check for specific test failures
pytest -k test_ssrf -v
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Write tests for new functionality
4. Run security scans: `bandit -r backend/` and `safety check`
5. Ensure all tests pass: `pytest`
6. Commit changes: `git commit -am 'Add feature'`
7. Push to branch: `git push origin feature/my-feature`
8. Open a Pull Request

## License

Built for educational purposes as part of the Scaler SDE Fullstack Assignment.

## Acknowledgments

- FastAPI for the excellent web framework
- httpx for async HTTP client capabilities
- Next.js for the frontend framework
- Security best practices from OWASP Top 10
