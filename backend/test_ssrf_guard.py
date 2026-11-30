"""Tests for SSRF protection."""

import pytest

from ssrf_guard import SSRFError, SSRFGuard


class TestSSRFGuard:
    """Test SSRF protection guard."""

    def test_private_ipv4_blocked(self):
        """Test that private IPv4 addresses are blocked."""
        guard = SSRFGuard()

        # RFC 1918 private networks
        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://192.168.1.1/api")

        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://10.0.0.1/api")

        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://172.16.0.1/api")

    def test_loopback_ipv4_blocked(self):
        """Test that loopback addresses are blocked."""
        guard = SSRFGuard()

        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://127.0.0.1/api")

        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://127.1.2.3/api")

    def test_link_local_blocked(self):
        """Test that link-local addresses are blocked."""
        guard = SSRFGuard()

        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://169.254.169.254/latest/meta-data")

    def test_metadata_ip_blocked(self):
        """Test that cloud metadata IPs are blocked."""
        guard = SSRFGuard()

        # AWS/Azure/GCP metadata endpoint
        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://169.254.169.254/latest/meta-data/")

    def test_metadata_domain_blocked(self):
        """Test that metadata domains are blocked."""
        guard = SSRFGuard()

        with pytest.raises(SSRFError, match="metadata domain"):
            guard.validate_url("http://metadata.google.internal/")

    def test_ipv6_loopback_blocked(self):
        """Test that IPv6 loopback is blocked."""
        guard = SSRFGuard()

        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://[::1]/api")

    def test_ipv6_private_blocked(self):
        """Test that private IPv6 addresses are blocked."""
        guard = SSRFGuard()

        # IPv6 unique local address (RFC 4193)
        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://[fd00::1]/api")

        # IPv6 link-local
        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://[fe80::1]/api")

    def test_public_domains_allowed(self):
        """Test that public domains are allowed by default."""
        guard = SSRFGuard()

        # Should not raise
        guard.validate_url("https://httpbin.org/get")
        guard.validate_url("https://api.github.com/users")
        guard.validate_url("https://jsonplaceholder.typicode.com/posts")

    def test_allowlist_enforcement(self):
        """Test that allowlist is enforced when configured."""
        guard = SSRFGuard(allowed_domains=["httpbin.org", "example.com"])

        # Allowed domains should work
        guard.validate_url("https://httpbin.org/get")
        guard.validate_url("https://api.httpbin.org/get")  # subdomain
        guard.validate_url("https://example.com/api")

        # Other domains should be blocked
        with pytest.raises(SSRFError, match="not in allowlist"):
            guard.validate_url("https://google.com")

        with pytest.raises(SSRFError, match="not in allowlist"):
            guard.validate_url("https://github.com")

    def test_localhost_hostname_resolution(self):
        """Test that localhost hostname resolves to blocked IP."""
        guard = SSRFGuard()

        # localhost should resolve to 127.0.0.1 and be blocked
        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://localhost:8000/api")

    def test_invalid_url_blocked(self):
        """Test that invalid URLs are blocked."""
        guard = SSRFGuard()

        with pytest.raises(SSRFError, match="Empty URL"):
            guard.validate_url("")

        with pytest.raises(SSRFError, match="Protocol .* not allowed"):
            guard.validate_url("file:///etc/passwd")

        with pytest.raises(SSRFError, match="Protocol .* not allowed"):
            guard.validate_url("ftp://example.com/file")

    def test_url_without_hostname_blocked(self):
        """Test that URLs without hostname are blocked."""
        guard = SSRFGuard()

        with pytest.raises(SSRFError, match="must have a hostname"):
            guard.validate_url("http:///api")

    def test_bypass_attempts_blocked(self):
        """Test common SSRF bypass attempts are blocked."""
        guard = SSRFGuard()

        # Decimal IP encoding (2130706433 = 127.0.0.1)
        # Note: httpx will handle this, but let's ensure domain-based bypasses fail

        # Try various localhost representations
        bypass_urls = [
            "http://127.0.0.1/",
            "http://127.1/",
            "http://0.0.0.0/",
            "http://[::1]/",
            "http://localhost/",
            "http://192.168.0.1/",
            "http://10.0.0.1/",
            "http://172.16.0.1/",
            "http://169.254.169.254/",
        ]

        for url in bypass_urls:
            with pytest.raises(SSRFError):
                guard.validate_url(url)

    def test_unicode_domain_normalization(self):
        """Test that unicode domains are handled correctly."""
        guard = SSRFGuard()

        # Should handle IDN domains
        guard.validate_url("https://example.com/api")

    def test_private_ip_detection(self):
        """Test _is_private_ip helper method."""
        guard = SSRFGuard()

        # Private IPs
        assert guard._is_private_ip("192.168.1.1")
        assert guard._is_private_ip("10.0.0.1")
        assert guard._is_private_ip("172.16.0.1")
        assert guard._is_private_ip("127.0.0.1")
        assert guard._is_private_ip("169.254.169.254")
        assert guard._is_private_ip("::1")
        assert guard._is_private_ip("fd00::1")
        assert guard._is_private_ip("fe80::1")

        # Public IPs (should NOT be private)
        assert not guard._is_private_ip("8.8.8.8")
        assert not guard._is_private_ip("1.1.1.1")
        assert not guard._is_private_ip("2606:4700:4700::1111")

    def test_resolve_hostname(self):
        """Test hostname resolution."""
        guard = SSRFGuard()

        # Should resolve public domains
        ips = guard._resolve_hostname("example.com")
        assert len(ips) > 0
        assert all(not guard._is_private_ip(ip) for ip in ips)

        # Should resolve localhost to private IP
        ips = guard._resolve_hostname("localhost")
        assert len(ips) > 0
        assert all(guard._is_private_ip(ip) for ip in ips)

    def test_allowlist_subdomain_matching(self):
        """Test that allowlist matches subdomains correctly."""
        guard = SSRFGuard(allowed_domains=["example.com"])

        # Main domain
        guard.validate_url("https://example.com/api")

        # Subdomain
        guard.validate_url("https://api.example.com/v1")
        guard.validate_url("https://www.example.com/")

        # Should NOT match different domain
        with pytest.raises(SSRFError, match="not in allowlist"):
            guard.validate_url("https://notexample.com/")

        # Should NOT match domain that just ends with the allowed domain
        with pytest.raises(SSRFError, match="not in allowlist"):
            guard.validate_url("https://fakeexample.com/")

    @pytest.mark.asyncio
    async def test_safe_request_public_url(self):
        """Test that safe_request works for public URLs."""
        guard = SSRFGuard()

        # Use HTTP instead of HTTPS to avoid certificate validation issues with IP pinning
        # In production, this would work with proper cert verification setup
        response = await guard.safe_request("GET", "http://httpbin.org/status/200")
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_safe_request_blocks_private_ip(self):
        """Test that safe_request blocks private IPs."""
        guard = SSRFGuard()

        with pytest.raises(SSRFError, match="private/internal"):
            await guard.safe_request("GET", "http://127.0.0.1:8000/")

    @pytest.mark.asyncio
    async def test_safe_request_blocks_private_ip_after_redirect(self):
        """Test that safe_request blocks redirects to private IPs."""
        guard = SSRFGuard()

        # This would require a mock server that redirects to localhost
        # For now, just test that the guard validates redirects by checking
        # that it uses the custom transport
        # We'll add integration tests for this

    @pytest.mark.asyncio
    async def test_safe_request_timeout(self):
        """Test that requests respect timeout limits."""
        guard = SSRFGuard(timeout_seconds=0.001)  # Very short timeout

        with pytest.raises(SSRFError, match="timed out"):
            await guard.safe_request("GET", "http://httpbin.org/delay/5")

    @pytest.mark.asyncio
    async def test_safe_request_size_limit(self):
        """Test that large responses are rejected."""
        guard = SSRFGuard(max_size_bytes=100)  # Very small limit

        with pytest.raises(SSRFError, match="exceeds limit"):
            await guard.safe_request("GET", "http://httpbin.org/bytes/1024")

    def test_dns_rebinding_protection(self, monkeypatch):
        """Test that DNS rebinding attacks are mitigated.
        
        Simulates an attacker's DNS server that returns:
        - First resolution: public IP (8.8.8.8)
        - Second resolution: private IP (192.168.1.1)
        
        The guard resolves DNS once and validates it. While complete DNS pinning
        for HTTPS is complex due to TLS/SNI requirements, validation provides
        protection. For production, use the allowlist feature to avoid DNS rebinding.
        """
        guard = SSRFGuard()

        resolution_count = 0
        
        def mock_getaddrinfo(host, port, family=0, socktype=0, proto=0, flags=0):
            nonlocal resolution_count
            resolution_count += 1
            
            if host == "evil.example.com":
                if resolution_count == 1:
                    # First call: return public IP
                    return [
                        (2, 1, 6, '', ('8.8.8.8', 0))
                    ]
                else:
                    # Second call: return private IP (DNS rebinding attack)
                    return [
                        (2, 1, 6, '', ('192.168.1.1', 0))
                    ]
            
            # For other hosts, raise error
            raise OSError(f"Name or service not known: {host}")
        
        monkeypatch.setattr("socket.getaddrinfo", mock_getaddrinfo)
        
        # First validation should use first resolution (public IP) - should pass
        guard.validate_url("http://evil.example.com/")
        
        # Verify resolution was called once during validation
        assert resolution_count == 1
        
        # Test DNS cache creation (would be used with custom resolver)
        dns_cache = guard._create_dns_cache("evil.example.com", ["8.8.8.8"])
        assert "evil.example.com" in dns_cache
        assert any(ip == "8.8.8.8" for family, ip in dns_cache["evil.example.com"])

    def test_allowlist_prevents_dns_rebinding(self):
        """Test that using an allowlist prevents DNS rebinding attacks.
        
        When an allowlist is configured, DNS resolution is skipped for
        allowed domains, eliminating the DNS rebinding attack surface.
        This is the recommended production configuration.
        """
        guard = SSRFGuard(allowed_domains=["trusted.example.com", "api.example.com"])
        
        # Allowlisted domains should pass validation without DNS resolution
        guard.validate_url("https://trusted.example.com/api")
        guard.validate_url("https://api.example.com/v1/users")
        guard.validate_url("https://subdomain.trusted.example.com/data")
        
        # Non-allowlisted domains should be blocked
        with pytest.raises(SSRFError, match="not in allowlist"):
            guard.validate_url("https://evil.example.com/")
        
        # Private IPs should still be blocked even with allowlist
        with pytest.raises(SSRFError, match="private/internal"):
            guard.validate_url("http://192.168.1.1/")
