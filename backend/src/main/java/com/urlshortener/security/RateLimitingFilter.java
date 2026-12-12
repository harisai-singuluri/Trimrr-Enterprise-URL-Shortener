package com.urlshortener.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Per-IP fixed-window rate limiter protecting auth and link-unlock endpoints
 * while allowing high-throughput public redirect and QR preview traffic.
 */
public class RateLimitingFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;
    private static final int AUTH_UNLOCK_LIMIT = 30;
    private static final int PUBLIC_REDIRECT_LIMIT = 10_000;
    private static final int DEFAULT_API_LIMIT = 600;
    private static final int MAX_TRACKED_KEYS = 100_000;
    private static final int MAX_IP_TOKEN_LENGTH = 64;

    private enum Tier {
        AUTH_UNLOCK(AUTH_UNLOCK_LIMIT),
        PUBLIC_REDIRECT(PUBLIC_REDIRECT_LIMIT),
        DEFAULT_API(DEFAULT_API_LIMIT);

        final int limit;

        Tier(int limit) {
            this.limit = limit;
        }
    }

    private static final class WindowCounter {
        volatile long windowStartMs;
        final AtomicInteger count = new AtomicInteger(0);

        WindowCounter(long windowStartMs) {
            this.windowStartMs = windowStartMs;
        }

        int incrementAndGet(long now) {
            if (now - windowStartMs >= WINDOW_MS) {
                synchronized (this) {
                    if (now - windowStartMs >= WINDOW_MS) {
                        windowStartMs = now;
                        count.set(0);
                    }
                }
            }
            return count.incrementAndGet();
        }

        long secondsUntilReset(long now) {
            long remainingMs = WINDOW_MS - (now - windowStartMs);
            return Math.max(1L, (remainingMs + 999L) / 1000L);
        }
    }

    private final ConcurrentHashMap<String, WindowCounter> counters = new ConcurrentHashMap<>();
    private final AtomicInteger requestTick = new AtomicInteger(0);
    private final AtomicBoolean cleanupRunning = new AtomicBoolean(false);
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public RateLimitingFilter(ObjectMapper objectMapper) {
        this(objectMapper, Clock.systemUTC());
    }

    public RateLimitingFilter(ObjectMapper objectMapper, Clock clock) {
        this.objectMapper = Objects.requireNonNull(objectMapper, "objectMapper must not be null");
        this.clock = Objects.requireNonNull(clock, "clock must not be null");
    }

    public void reset() {
        counters.clear();
        requestTick.set(0);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        if (path == null) {
            return false;
        }
        return path.equals("/")
                || path.equals("/health")
                || path.equals("/api/health")
                || path.startsWith("/api/health/")
                || path.startsWith("/uploads/")
                || path.startsWith("/swagger-ui")
                || path.startsWith("/v3/api-docs")
                || path.startsWith("/h2-console");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String path = request.getRequestURI();
        Tier tier = resolveTier(path != null ? path : "");
        String clientIp = extractClientIp(request);
        String key = tier.name() + ":" + clientIp;

        long now = clock.millis();
        maybeEvictStaleEntries(now);

        WindowCounter counter = counters.get(key);
        if (counter == null) {
            if (counters.size() >= MAX_TRACKED_KEYS) {
                evictExpiredEntries(now);
            }
            if (counters.size() < MAX_TRACKED_KEYS) {
                WindowCounter fresh = new WindowCounter(now);
                WindowCounter existing = counters.putIfAbsent(key, fresh);
                counter = existing != null ? existing : fresh;
            }
        }

        int currentCount = counter != null ? counter.incrementAndGet(now) : 1;
        int remaining = Math.max(0, tier.limit - currentCount);

        response.setHeader("X-RateLimit-Limit", String.valueOf(tier.limit));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(remaining));

        if (currentCount > tier.limit) {
            long retryAfter = counter != null ? counter.secondsUntilReset(now) : 60L;
            response.setHeader("Retry-After", String.valueOf(retryAfter));
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("timestamp", Instant.now(clock).toString());
            body.put("status", HttpStatus.TOO_MANY_REQUESTS.value());
            body.put("error", "Too Many Requests");
            body.put("message", "Too many requests. Please wait a moment and try again.");

            objectMapper.writeValue(response.getOutputStream(), body);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private Tier resolveTier(String path) {
        if (path.equals("/api/auth/login")
                || path.equals("/api/auth/register")
                || path.startsWith("/api/urls/unlock/")) {
            return Tier.AUTH_UNLOCK;
        }
        if (path.equals("/api/urls/preview-qr")
                || path.startsWith("/r/")
                || path.startsWith("/api/urls/resolve/")) {
            return Tier.PUBLIC_REDIRECT;
        }
        return Tier.DEFAULT_API;
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int commaIdx = forwarded.indexOf(',');
            String firstHop = (commaIdx >= 0 ? forwarded.substring(0, commaIdx) : forwarded).trim();
            if (isValidIpToken(firstHop)) {
                return firstHop;
            }
        }
        String remoteAddr = request.getRemoteAddr();
        return remoteAddr != null && !remoteAddr.isBlank() ? remoteAddr.trim() : "unknown";
    }

    private boolean isValidIpToken(String token) {
        if (token.isEmpty() || token.length() > MAX_IP_TOKEN_LENGTH || "unknown".equalsIgnoreCase(token)) {
            return false;
        }
        for (int i = 0; i < token.length(); i++) {
            char c = token.charAt(i);
            if (Character.isWhitespace(c) || Character.isISOControl(c)) {
                return false;
            }
        }
        return true;
    }

    private void maybeEvictStaleEntries(long now) {
        if ((requestTick.incrementAndGet() & 0x3FF) == 0 || counters.size() > MAX_TRACKED_KEYS) {
            evictExpiredEntries(now);
        }
    }

    private void evictExpiredEntries(long now) {
        if (!cleanupRunning.compareAndSet(false, true)) {
            return;
        }
        try {
            long staleThreshold = WINDOW_MS * 2;
            counters.entrySet().removeIf(entry -> (now - entry.getValue().windowStartMs) >= staleThreshold);
        } finally {
            cleanupRunning.set(false);
        }
    }
}
