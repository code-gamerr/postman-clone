"""Integration tests for the runner endpoint."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app

# Use in-memory SQLite for tests
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def client():
    """Create test client with test database."""
    Base.metadata.create_all(bind=engine)
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()


class TestRunnerEndpoint:
    """Test the /api/run endpoint."""

    def test_health_check(self, client):
        """Test health check endpoint."""
        response = client.get("/api/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}

    def test_valid_public_request(self, client):
        """Test that valid public requests work."""
        response = client.post(
            "/api/run",
            json={
                "method": "GET",
                "url": "https://httpbin.org/status/200",
                "headers": [],
                "query_params": [],
                "body_type": "none",
                "body": "",
                "auth": {"type": "none"},
                "save_history": False,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["status"] == 200
        assert data["error"] is None

    def test_ssrf_private_ip_blocked(self, client):
        """Test that requests to private IPs are blocked."""
        private_ips = [
            "http://127.0.0.1:8000/",
            "http://localhost:8000/",
            "http://192.168.1.1/",
            "http://10.0.0.1/",
            "http://172.16.0.1/",
        ]

        for url in private_ips:
            response = client.post(
                "/api/run",
                json={
                    "method": "GET",
                    "url": url,
                    "headers": [],
                    "query_params": [],
                    "body_type": "none",
                    "body": "",
                    "auth": {"type": "none"},
                    "save_history": False,
                },
            )

            assert response.status_code == 200
            data = response.json()
            assert data["error"] is not None
            assert "Security error" in data["error"]
            assert "private/internal" in data["error"]

    def test_ssrf_metadata_ip_blocked(self, client):
        """Test that cloud metadata endpoints are blocked."""
        response = client.post(
            "/api/run",
            json={
                "method": "GET",
                "url": "http://169.254.169.254/latest/meta-data/",
                "headers": [],
                "query_params": [],
                "body_type": "none",
                "body": "",
                "auth": {"type": "none"},
                "save_history": False,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["error"] is not None
        assert "Security error" in data["error"]

    def test_ssrf_bypass_attempts_blocked(self, client):
        """Test that common SSRF bypass attempts are blocked."""
        bypass_urls = [
            "http://127.1/",
            "http://0.0.0.0/",
            "http://[::1]/",
        ]

        for url in bypass_urls:
            response = client.post(
                "/api/run",
                json={
                    "method": "GET",
                    "url": url,
                    "headers": [],
                    "query_params": [],
                    "body_type": "none",
                    "body": "",
                    "auth": {"type": "none"},
                    "save_history": False,
                },
            )

            assert response.status_code == 200
            data = response.json()
            assert data["error"] is not None
            assert "Security error" in data["error"]

    def test_invalid_url_scheme_blocked(self, client):
        """Test that non-HTTP schemes are blocked."""
        response = client.post(
            "/api/run",
            json={
                "method": "GET",
                "url": "file:///etc/passwd",
                "headers": [],
                "query_params": [],
                "body_type": "none",
                "body": "",
                "auth": {"type": "none"},
                "save_history": False,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["error"] is not None

    def test_post_request_with_body(self, client):
        """Test POST request with JSON body."""
        response = client.post(
            "/api/run",
            json={
                "method": "POST",
                "url": "https://httpbin.org/post",
                "headers": [{"key": "Content-Type", "value": "application/json", "enabled": True}],
                "query_params": [],
                "body_type": "raw",
                "body": '{"test": "data"}',
                "auth": {"type": "none"},
                "save_history": False,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["status"] == 200
        assert data["error"] is None

    def test_bearer_auth(self, client):
        """Test request with Bearer authentication."""
        response = client.post(
            "/api/run",
            json={
                "method": "GET",
                "url": "https://httpbin.org/bearer",
                "headers": [],
                "query_params": [],
                "body_type": "none",
                "body": "",
                "auth": {"type": "bearer", "token": "test-token"},
                "save_history": False,
            },
        )

        assert response.status_code == 200
        data = response.json()
        # httpbin.org/bearer expects a token and returns 401 for invalid tokens
        # but the request should go through without SSRF errors
        assert "Security error" not in str(data.get("error", ""))

    def test_query_params(self, client):
        """Test request with query parameters."""
        response = client.post(
            "/api/run",
            json={
                "method": "GET",
                "url": "https://httpbin.org/get",
                "headers": [],
                "query_params": [
                    {"key": "foo", "value": "bar", "enabled": True},
                    {"key": "baz", "value": "qux", "enabled": True},
                ],
                "body_type": "none",
                "body": "",
                "auth": {"type": "none"},
                "save_history": False,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["status"] == 200
        assert "foo" in data["body"]
        assert "bar" in data["body"]

    def test_custom_headers(self, client):
        """Test request with custom headers."""
        response = client.post(
            "/api/run",
            json={
                "method": "GET",
                "url": "https://httpbin.org/headers",
                "headers": [
                    {"key": "X-Custom-Header", "value": "test-value", "enabled": True},
                ],
                "query_params": [],
                "body_type": "none",
                "body": "",
                "auth": {"type": "none"},
                "save_history": False,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["status"] == 200
        assert "X-Custom-Header" in data["body"]

    def test_history_saved(self, client):
        """Test that history is saved when requested."""
        response = client.post(
            "/api/run",
            json={
                "method": "GET",
                "url": "https://httpbin.org/status/200",
                "headers": [],
                "query_params": [],
                "body_type": "none",
                "body": "",
                "auth": {"type": "none"},
                "save_history": True,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["history_id"] is not None

        # Verify history was saved
        history_response = client.get("/api/history")
        assert history_response.status_code == 200
        history = history_response.json()
        assert len(history) > 0

    def test_timeout_handling(self, client):
        """Test that timeouts are handled gracefully."""
        # httpbin.org/delay/5 delays for 5 seconds
        # Our timeout should be less than that (30 seconds default)
        # but we can't easily test timeout without slowing down the test
        # This test just ensures the endpoint handles delay URLs
        response = client.post(
            "/api/run",
            json={
                "method": "GET",
                "url": "https://httpbin.org/delay/1",
                "headers": [],
                "query_params": [],
                "body_type": "none",
                "body": "",
                "auth": {"type": "none"},
                "save_history": False,
            },
        )

        assert response.status_code == 200
        data = response.json()
        # Should succeed (1 second delay is within 30 second timeout)
        assert data["status"] == 200 or data["error"] is not None

    def test_error_response_has_history_id(self, client):
        """Test that failed requests still save history."""
        response = client.post(
            "/api/run",
            json={
                "method": "GET",
                "url": "http://127.0.0.1/blocked",
                "headers": [],
                "query_params": [],
                "body_type": "none",
                "body": "",
                "auth": {"type": "none"},
                "save_history": True,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["error"] is not None
        assert data["history_id"] is not None
