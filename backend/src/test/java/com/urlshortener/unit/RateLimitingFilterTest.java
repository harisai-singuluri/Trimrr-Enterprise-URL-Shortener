package com.urlshortener.unit;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.urlshortener.security.RateLimitingFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RateLimitingFilterTest {

    private static final class MutableClock extends Clock {
        private final AtomicReference<Instant> current;
        private final ZoneId zone;

        MutableClock(Instant initial) {
            this.current = new AtomicReference<>(initial);
            this.zone = ZoneOffset.UTC;
        }

        void advanceSeconds(long seconds) {
            current.updateAndGet(t -> t.plusSeconds(seconds));
        }

        @Override
        public ZoneId getZone() {
            return zone;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return current.get();
        }
    }

    private ObjectMapper objectMapper;
    private MutableClock clock;
    private RateLimitingFilter filter;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        clock = new MutableClock(Instant.parse("2026-12-12T10:00:00Z"));
        filter = new RateLimitingFilter(objectMapper, clock);
    }

    private MockHttpServletRequest request(String method, String uri, String remoteAddr) {
        MockHttpServletRequest req = new MockHttpServletRequest(method, uri);
        req.setRequestURI(uri);
        req.setRemoteAddr(remoteAddr);
        return req;
    }

    @Test
    @DisplayName("AUTH_UNLOCK allows 30 requests/min and blocks 31st with 429 JSON and Retry-After")
    void enforcesAuthUnlockLimitAndResetsAfterWindow() throws ServletException, IOException {
        for (int i = 1; i <= 30; i++) {
            MockHttpServletRequest req = request("POST", "/api/auth/login", "198.51.100.1");
            MockHttpServletResponse res = new MockHttpServletResponse();
            FilterChain chain = mock(FilterChain.class);

            filter.doFilter(req, res, chain);

            verify(chain, times(1)).doFilter(req, res);
            assertEquals("30", res.getHeader("X-RateLimit-Limit"));
            assertEquals(String.valueOf(30 - i), res.getHeader("X-RateLimit-Remaining"));
            assertEquals(200, res.getStatus());
        }

        // 31st request within same 60s window is blocked
        MockHttpServletRequest blockedReq = request("POST", "/api/urls/unlock/secret1", "198.51.100.1");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        FilterChain blockedChain = mock(FilterChain.class);

        filter.doFilter(blockedReq, blockedRes, blockedChain);

        verifyNoInteractions(blockedChain);
        assertEquals(429, blockedRes.getStatus());
        assertEquals("0", blockedRes.getHeader("X-RateLimit-Remaining"));
        assertEquals("60", blockedRes.getHeader("Retry-After"));
        assertTrue(blockedRes.getContentType().startsWith("application/json"));

        JsonNode json = objectMapper.readTree(blockedRes.getContentAsString());
        assertEquals(429, json.get("status").asInt());
        assertEquals("Too Many Requests", json.get("error").asText());
        assertEquals("2026-12-12T10:00:00Z", json.get("timestamp").asText());
        assertTrue(json.get("message").asText().contains("Too many requests"));

        // Advance clock by 61 seconds -> window resets
        clock.advanceSeconds(61);

        MockHttpServletRequest resetReq = request("POST", "/api/auth/register", "198.51.100.1");
        MockHttpServletResponse resetRes = new MockHttpServletResponse();
        FilterChain resetChain = mock(FilterChain.class);

        filter.doFilter(resetReq, resetRes, resetChain);

        verify(resetChain, times(1)).doFilter(resetReq, resetRes);
        assertEquals(200, resetRes.getStatus());
        assertEquals("29", resetRes.getHeader("X-RateLimit-Remaining"));
    }

    @Test
    @DisplayName("Isolates buckets by first-hop X-Forwarded-For and falls back to remoteAddr on invalid header")
    void isolatesXForwardedForFirstHopAndFallsBackWhenInvalid() throws ServletException, IOException {
        for (int i = 0; i < 30; i++) {
            MockHttpServletRequest req = request("POST", "/api/auth/login", "10.0.0.5");
            req.addHeader("X-Forwarded-For", "203.0.113.10, 10.0.0.1");
            filter.doFilter(req, new MockHttpServletResponse(), new MockFilterChain());
        }

        // Different first-hop IP sharing same proxy remoteAddr is unaffected
        MockHttpServletRequest otherClient = request("POST", "/api/auth/login", "10.0.0.5");
        otherClient.addHeader("X-Forwarded-For", "203.0.113.11, 10.0.0.1");
        MockHttpServletResponse otherRes = new MockHttpServletResponse();
        filter.doFilter(otherClient, otherRes, new MockFilterChain());
        assertEquals(200, otherRes.getStatus());
        assertEquals("29", otherRes.getHeader("X-RateLimit-Remaining"));

        // Spoofed/invalid X-Forwarded-For tokens fall back to remoteAddr ("10.0.0.99")
        for (String invalidHeader : new String[]{"unknown", "bad ip with spaces", "a".repeat(65), "1.2.3.4\nX"}) {
            MockHttpServletRequest req = request("POST", "/api/auth/login", "10.0.0.99");
            req.addHeader("X-Forwarded-For", invalidHeader);
            filter.doFilter(req, new MockHttpServletResponse(), new MockFilterChain());
        }

        // Next request from remoteAddr 10.0.0.99 without X-Forwarded-For should reflect 4 consumed requests
        MockHttpServletRequest directReq = request("POST", "/api/auth/login", "10.0.0.99");
        MockHttpServletResponse directRes = new MockHttpServletResponse();
        filter.doFilter(directReq, directRes, new MockFilterChain());
        assertEquals("25", directRes.getHeader("X-RateLimit-Remaining"));
    }

    @Test
    @DisplayName("Bypasses OPTIONS preflight, health endpoints, uploads, and docs")
    void bypassesOptionsAndHealthEndpoints() throws ServletException, IOException {
        String[] bypassedUris = {"/", "/health", "/api/health", "/api/health/ready", "/uploads/dp-1.png", "/swagger-ui/index.html"};
        for (String uri : bypassedUris) {
            MockHttpServletRequest req = request("GET", uri, "198.51.100.2");
            MockHttpServletResponse res = new MockHttpServletResponse();
            FilterChain chain = mock(FilterChain.class);

            filter.doFilter(req, res, chain);

            verify(chain, times(1)).doFilter(req, res);
            assertNull(res.getHeader("X-RateLimit-Limit"), "Bypassed URI should not get rate limit headers: " + uri);
        }

        MockHttpServletRequest optionsReq = request("OPTIONS", "/api/auth/login", "198.51.100.2");
        MockHttpServletResponse optionsRes = new MockHttpServletResponse();
        FilterChain optionsChain = mock(FilterChain.class);

        filter.doFilter(optionsReq, optionsRes, optionsChain);

        verify(optionsChain, times(1)).doFilter(optionsReq, optionsRes);
        assertNull(optionsRes.getHeader("X-RateLimit-Limit"));
    }

    @Test
    @DisplayName("Applies distinct limits for PUBLIC_REDIRECT and DEFAULT_API tiers")
    void appliesPublicRedirectAndDefaultApiLimits() throws ServletException, IOException {
        MockHttpServletRequest redirectReq = request("GET", "/r/abc123", "198.51.100.3");
        MockHttpServletResponse redirectRes = new MockHttpServletResponse();
        filter.doFilter(redirectReq, redirectRes, new MockFilterChain());
        assertEquals("10000", redirectRes.getHeader("X-RateLimit-Limit"));

        MockHttpServletRequest apiReq = request("GET", "/api/urls", "198.51.100.3");
        MockHttpServletResponse apiRes = new MockHttpServletResponse();
        filter.doFilter(apiReq, apiRes, new MockFilterChain());
        assertEquals("600", apiRes.getHeader("X-RateLimit-Limit"));
    }
}
