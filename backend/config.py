"""Configuration for the API client backend."""

import os
from typing import Optional


class Config:
    """Application configuration."""

    # CORS configuration
    # In production, set this to your frontend domain(s)
    # Example: ["https://your-frontend.com", "https://app.your-domain.com"]
    CORS_ORIGINS: list[str] = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://localhost:3001"
    ).split(",")

    # SSRF protection configuration
    # Domains allowed for outbound requests (empty list = block all private IPs only)
    # Example: ["api.example.com", "httpbin.org"]
    SSRF_ALLOWED_DOMAINS: Optional[list[str]] = None
    if os.getenv("SSRF_ALLOWED_DOMAINS"):
        SSRF_ALLOWED_DOMAINS = os.getenv("SSRF_ALLOWED_DOMAINS", "").split(",")

    # Maximum response size (10MB default)
    SSRF_MAX_SIZE_BYTES: int = int(os.getenv("SSRF_MAX_SIZE_BYTES", 10 * 1024 * 1024))

    # Request timeout (30 seconds default)
    SSRF_TIMEOUT_SECONDS: float = float(os.getenv("SSRF_TIMEOUT_SECONDS", 30.0))

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./app.db")

    # Development mode
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"


config = Config()
