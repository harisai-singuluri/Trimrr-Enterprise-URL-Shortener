package com.urlshortener.service;

import com.urlshortener.entity.Url;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Bounded high-throughput in-memory cache for public link metadata lookups.
 * Stores immutable scalar snapshots so concurrent requests never share mutable JPA entities
 * or trigger lazy-loading errors outside a Hibernate session.
 */
@Service
public class UrlCacheService {

    static final int MAX_ENTRIES = 50_000;
    static final long TTL_MILLIS = 60_000L;
    static final int MAX_NEGATIVE_ENTRIES = 20_000;
    static final long NEGATIVE_TTL_MILLIS = 15_000L;

    private record CachedUrl(
            Long id,
            String title,
            String originalUrl,
            String shortUrl,
            String customUrl,
            String qrCode,
            String qrForegroundColor,
            String qrBackgroundColor,
            String password,
            Integer maxClicks,
            LocalDateTime expiresAt,
            Boolean isActive,
            Integer clickCount,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        static CachedUrl from(Url url) {
            return new CachedUrl(
                    url.getId(),
                    url.getTitle(),
                    url.getOriginalUrl(),
                    url.getShortUrl(),
                    url.getCustomUrl(),
                    url.getQrCode(),
                    url.getQrForegroundColor(),
                    url.getQrBackgroundColor(),
                    url.getPassword(),
                    url.getMaxClicks(),
                    url.getExpiresAt(),
                    url.getIsActive(),
                    url.getClickCount(),
                    url.getCreatedAt(),
                    url.getUpdatedAt()
            );
        }

        Url toUrl() {
            return Url.builder()
                    .id(id)
                    .title(title)
                    .originalUrl(originalUrl)
                    .shortUrl(shortUrl)
                    .customUrl(customUrl)
                    .qrCode(qrCode)
                    .qrForegroundColor(qrForegroundColor)
                    .qrBackgroundColor(qrBackgroundColor)
                    .password(password)
                    .maxClicks(maxClicks)
                    .expiresAt(expiresAt)
                    .isActive(isActive)
                    .clickCount(clickCount)
                    .createdAt(createdAt)
                    .updatedAt(updatedAt)
                    .build();
        }
    }

    private static final class CacheEntry {
        final CachedUrl value;
        final long expiresAtMillis;
        volatile long lastAccessNanos;

        CacheEntry(CachedUrl value, long expiresAtMillis, long lastAccessNanos) {
            this.value = value;
            this.expiresAtMillis = expiresAtMillis;
            this.lastAccessNanos = lastAccessNanos;
        }
    }

    private final ConcurrentHashMap<String, CacheEntry> cache = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Long> missingCodes = new ConcurrentHashMap<>();
    private final AtomicBoolean pruning = new AtomicBoolean(false);
    private final AtomicBoolean negativePruning = new AtomicBoolean(false);

    public Optional<Url> get(String code) {
        if (code == null || code.isBlank()) {
            return Optional.empty();
        }
        CacheEntry entry = cache.get(code);
        if (entry == null) {
            return Optional.empty();
        }
        long now = System.currentTimeMillis();
        if (now > entry.expiresAtMillis) {
            cache.remove(code, entry);
            return Optional.empty();
        }
        entry.lastAccessNanos = System.nanoTime();
        return Optional.of(entry.value.toUrl());
    }

    public boolean isMissing(String code) {
        if (code == null || code.isBlank()) {
            return false;
        }
        Long expiresAt = missingCodes.get(code);
        if (expiresAt == null) {
            return false;
        }
        if (System.currentTimeMillis() > expiresAt) {
            missingCodes.remove(code, expiresAt);
            return false;
        }
        return true;
    }

    public void putMissing(String code) {
        if (code == null || code.isBlank() || cache.containsKey(code)) {
            return;
        }
        long now = System.currentTimeMillis();
        if (missingCodes.size() >= MAX_NEGATIVE_ENTRIES) {
            pruneMissing(now);
        }
        if (missingCodes.size() < MAX_NEGATIVE_ENTRIES) {
            missingCodes.put(code, now + NEGATIVE_TTL_MILLIS);
        }
    }

    public void put(Url url) {
        if (url == null || url.getShortUrl() == null || url.getShortUrl().isBlank()) {
            return;
        }
        missingCodes.remove(url.getShortUrl());
        if (url.getCustomUrl() != null && !url.getCustomUrl().isBlank()) {
            missingCodes.remove(url.getCustomUrl());
        }
        long now = System.currentTimeMillis();
        if (cache.size() >= MAX_ENTRIES) {
            prune(now);
        }
        if (cache.size() >= MAX_ENTRIES) {
            return;
        }
        CachedUrl snapshot = CachedUrl.from(url);
        CacheEntry entry = new CacheEntry(snapshot, now + TTL_MILLIS, System.nanoTime());
        cache.put(url.getShortUrl(), entry);
        if (url.getCustomUrl() != null && !url.getCustomUrl().isBlank()) {
            cache.put(url.getCustomUrl(), entry);
        }
    }

    public void evict(String shortUrl, String customUrl) {
        if (shortUrl != null && !shortUrl.isBlank()) {
            cache.remove(shortUrl);
            missingCodes.remove(shortUrl);
        }
        if (customUrl != null && !customUrl.isBlank()) {
            cache.remove(customUrl);
            missingCodes.remove(customUrl);
        }
    }

    public void clear() {
        cache.clear();
        missingCodes.clear();
    }

    private void pruneMissing(long now) {
        if (!negativePruning.compareAndSet(false, true)) {
            return;
        }
        try {
            missingCodes.entrySet().removeIf(e -> now > e.getValue());
            if (missingCodes.size() >= MAX_NEGATIVE_ENTRIES) {
                missingCodes.clear();
            }
        } finally {
            negativePruning.set(false);
        }
    }

    private void prune(long now) {
        if (!pruning.compareAndSet(false, true)) {
            return;
        }
        try {
            cache.entrySet().removeIf(e -> now > e.getValue().expiresAtMillis);
            if (cache.size() >= MAX_ENTRIES) {
                int targetRemovals = Math.max(1, MAX_ENTRIES / 10);
                cache.entrySet().stream()
                        .sorted(Comparator.comparingLong(e -> e.getValue().lastAccessNanos))
                        .limit(targetRemovals)
                        .map(Map.Entry::getKey)
                        .forEach(cache::remove);
            }
        } finally {
            pruning.set(false);
        }
    }
}
