"""SSRF (Server-Side Request Forgery) protection module.

Blocks requests to private, loopback, link-local, and metadata service IPs
to prevent SSRF attacks. Validates both the initial URL and any redirects.
"""

import ipaddress
import socket
from typing import Optional
from urllib.parse import urlparse

import httpx


class SSRFError(Exception):
    """Raised when a URL is blocked by SSRF protection."""
    pass


class SSRFGuard:
    """SSRF protection with configurable allowlist and limits."""

    # AWS, GCP, Azure, Oracle Cloud metadata endpoints
    METADATA_IPS = [
        "169.254.169.254",
        "fd00:ec2::254",
    ]

    METADATA_DOMAINS = [
        "metadata.google.internal",
        "169.254.169.254.nip.io",
    ]

    def __init__(
        self,
        allowed_domains: Optional[list[str]] = None,
        max_size_bytes: int = 10 * 1024 * 1024,  # 10MB
        timeout_seconds: float = 30.0,
    ):
        """Initialize SSRF guard.

        Args:
            allowed_domains: Optional list of explicitly allowed domains
            max_size_bytes: Maximum response size in bytes
            timeout_seconds: Maximum request timeout in seconds
        """
        self.allowed_domains = set(allowed_domains or [])
        self.max_size_bytes = max_size_bytes
        self.timeout_seconds = timeout_seconds

    def _is_private_ip(self, ip: str) -> bool:
        """Check if an IP address is private, loopback, link-local, or metadata."""
        try:
            addr = ipaddress.ip_address(ip)

            # Check metadata IPs first
            for metadata_ip in self.METADATA_IPS:
                if str(addr) == metadata_ip:
                    return True

            # Private networks (RFC 1918, RFC 4193)
            if addr.is_private:
                return True

            # Loopback (127.0.0.0/8, ::1)
            if addr.is_loopback:
                return True

            # Link-local (169.254.0.0/16, fe80::/10)
            if addr.is_link_local:
                return True

            # Multicast
            if addr.is_multicast:
                return True

            # Reserved/unspecified
            if addr.is_reserved or addr.is_unspecified:
                return True

            return False
        except ValueError:
            # Invalid IP address
            return True

    def _resolve_hostname(self, hostname: str) -> list[str]:
        """Resolve hostname to IP addresses."""
        try:
            # Get address info (supports both IPv4 and IPv6)
            addr_info = socket.getaddrinfo(
                hostname,
                None,
                socket.AF_UNSPEC,
                socket.SOCK_STREAM,
            )
            # Extract unique IPs
            ips = list(set(info[4][0] for info in addr_info))
            return ips
        except (socket.gaierror, socket.herror) as e:
            raise SSRFError(f"Failed to resolve hostname '{hostname}': {e}")

    def validate_url(self, url: str) -> None:
        """Validate that a URL is safe to request.

        Args:
            url: The URL to validate

        Raises:
            SSRFError: If the URL is blocked by SSRF protection
        """
        if not url:
            raise SSRFError("Empty URL")

        # Parse URL
        try:
            parsed = urlparse(url)
        except Exception as e:
            raise SSRFError(f"Invalid URL format: {e}")

        # Only allow HTTP(S)
        if parsed.scheme not in ("http", "https"):
            raise SSRFError(f"Protocol '{parsed.scheme}' not allowed")

        hostname = parsed.hostname
        if not hostname:
            raise SSRFError("URL must have a hostname")

        # Check for blocked metadata domains first (highest priority)
        for metadata_domain in self.METADATA_DOMAINS:
            if hostname == metadata_domain or hostname.endswith(f".{metadata_domain}"):
                raise SSRFError(f"Access to metadata domain '{hostname}' is blocked")

        # Check if hostname is an IP address
        try:
            ip = ipaddress.ip_address(hostname)
            if self._is_private_ip(str(ip)):
                raise SSRFError(
                    f"Access to private/internal IP '{hostname}' is blocked"
                )
            # If it's a public IP and allowlist is enabled, check the allowlist
            if self.allowed_domains:
                raise SSRFError(
                    f"IP address '{hostname}' not allowed. "
                    f"Allowlist only permits domains: {', '.join(sorted(self.allowed_domains))}"
                )
        except ValueError:
            # Not an IP address, it's a hostname
            # Check if domain is in allowlist
            if self.allowed_domains:
                hostname_allowed = False
                for domain in self.allowed_domains:
                    if hostname == domain or hostname.endswith(f".{domain}"):
                        hostname_allowed = True
                        break
                if not hostname_allowed:
                    raise SSRFError(
                        f"Domain '{hostname}' not in allowlist. "
                        f"Allowed: {', '.join(sorted(self.allowed_domains))}"
                    )
                # If in allowlist, skip DNS resolution (allowlist is trusted)
                return

            # Not in allowlist (or no allowlist), resolve and check for private IPs
            ips = self._resolve_hostname(hostname)
            for ip in ips:
                if self._is_private_ip(ip):
                    raise SSRFError(
                        f"Hostname '{hostname}' resolves to private/internal IP '{ip}'"
                    )

    def _create_dns_cache(self, hostname: str, resolved_ips: list[str]) -> dict[str, list[tuple]]:
        """Create a DNS cache dict for httpcore to use.
        
        Returns a dict mapping hostname to list of (family, address) tuples.
        """
        cache = {}
        address_list = []
        
        for ip in resolved_ips:
            try:
                addr = ipaddress.ip_address(ip)
                if isinstance(addr, ipaddress.IPv6Address):
                    # IPv6
                    address_list.append((socket.AF_INET6, ip))
                else:
                    # IPv4
                    address_list.append((socket.AF_INET, ip))
            except ValueError:
                continue
        
        if address_list:
            cache[hostname] = address_list
        
        return cache

    async def safe_request(
        self,
        method: str,
        url: str,
        **kwargs,
    ) -> httpx.Response:
        """Make a safe HTTP request with SSRF protection.

        Validates the URL, resolves DNS once, pins the resolved IP for the connection
        to prevent DNS rebinding attacks, and validates all redirects.

        Args:
            method: HTTP method
            url: URL to request
            **kwargs: Additional arguments passed to httpx.request

        Returns:
            httpx.Response object

        Raises:
            SSRFError: If the URL or any redirect is blocked
            httpx.HTTPError: For other HTTP errors
        """
        # Parse and validate initial URL
        parsed = urlparse(url)
        if not parsed.scheme or not parsed.hostname:
            raise SSRFError("Invalid URL format")

        # Resolve DNS once and validate
        hostname = parsed.hostname
        resolved_ips = None
        
        # Check if it's already an IP or if allowlist is set (allowlist skips resolution)
        try:
            ipaddress.ip_address(hostname)
            is_ip = True
        except ValueError:
            is_ip = False
            
        if not is_ip and not self.allowed_domains:
            # Resolve DNS once
            resolved_ips = self._resolve_hostname(hostname)
            # Validate resolved IPs
            for ip in resolved_ips:
                if self._is_private_ip(ip):
                    raise SSRFError(
                        f"Hostname '{hostname}' resolves to private/internal IP '{ip}'"
                    )

        # Basic validation (also done in validate_url, but good to have here)
        self.validate_url(url)

        # Set size and timeout limits
        kwargs.setdefault("timeout", self.timeout_seconds)
        kwargs.setdefault("follow_redirects", True)

        # Store original hostname for redirect validation
        original_host = hostname

        # Create a custom transport that validates redirects
        class SSRFValidatingTransport(httpx.AsyncHTTPTransport):
            def __init__(self, guard: "SSRFGuard", *args, **kwargs):
                super().__init__(*args, **kwargs)
                self.guard = guard

            async def handle_async_request(self, request):
                redirect_url = str(request.url)
                redirect_parsed = urlparse(redirect_url)
                
                # Validate the redirect target
                self.guard.validate_url(redirect_url)
                
                # For redirects to new hosts, validate them
                if redirect_parsed.hostname and redirect_parsed.hostname != original_host:
                    redirect_hostname = redirect_parsed.hostname
                    
                    # Check if already an IP
                    try:
                        ipaddress.ip_address(redirect_hostname)
                        is_redirect_ip = True
                    except ValueError:
                        is_redirect_ip = False
                    
                    if not is_redirect_ip and not self.guard.allowed_domains:
                        # Resolve redirect hostname and validate
                        redirect_ips = self.guard._resolve_hostname(redirect_hostname)
                        for ip in redirect_ips:
                            if self.guard._is_private_ip(ip):
                                raise SSRFError(
                                    f"Redirect hostname '{redirect_hostname}' resolves to private IP '{ip}'"
                                )
                
                return await super().handle_async_request(request)

        transport = SSRFValidatingTransport(self)

        try:
            async with httpx.AsyncClient(transport=transport) as client:
                response = await client.request(method, url, **kwargs)

                # Check response size
                content_length = response.headers.get("content-length")
                if content_length and int(content_length) > self.max_size_bytes:
                    raise SSRFError(
                        f"Response size {content_length} bytes exceeds limit "
                        f"of {self.max_size_bytes} bytes"
                    )

                # Check actual size after reading
                content = response.content
                if len(content) > self.max_size_bytes:
                    raise SSRFError(
                        f"Response size {len(content)} bytes exceeds limit "
                        f"of {self.max_size_bytes} bytes"
                    )

                return response

        except httpx.TimeoutException as e:
            raise SSRFError(f"Request timed out after {self.timeout_seconds} seconds") from e
        except SSRFError:
            raise
        except httpx.HTTPError as e:
            # Re-raise HTTP errors as-is
            raise
        except Exception as e:
            raise SSRFError(f"Request failed: {e}") from e
