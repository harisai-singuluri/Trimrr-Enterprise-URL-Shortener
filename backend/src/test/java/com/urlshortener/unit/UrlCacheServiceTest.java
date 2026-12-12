package com.urlshortener.unit;

import com.urlshortener.entity.Url;
import com.urlshortener.service.UrlCacheService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class UrlCacheServiceTest {

    private UrlCacheService cacheService;

    @BeforeEach
    void setUp() {
        cacheService = new UrlCacheService();
    }

    private Url sampleUrl(String shortUrl, String customUrl) {
        return Url.builder()
                .id(42L)
                .title("Docs")
                .originalUrl("https://example.com/docs")
                .shortUrl(shortUrl)
                .customUrl(customUrl)
                .qrCode("data:image/png;base64,AAA")
                .qrForegroundColor("#0F172A")
                .qrBackgroundColor("#FFFFFF")
                .maxClicks(10)
                .expiresAt(LocalDateTime.of(2030, 1, 1, 0, 0))
                .isActive(true)
                .clickCount(3)
                .build();
    }

    @Test
    @DisplayName("Stores and retrieves URL by both shortUrl and customUrl")
    void putAndGetByShortAndCustomUrl() {
        Url url = sampleUrl("abc123", "my-docs");
        cacheService.put(url);

        Optional<Url> byShort = cacheService.get("abc123");
        Optional<Url> byCustom = cacheService.get("my-docs");

        assertTrue(byShort.isPresent());
        assertTrue(byCustom.isPresent());
        assertEquals(42L, byShort.get().getId());
        assertEquals("https://example.com/docs", byCustom.get().getOriginalUrl());
        assertEquals(10, byCustom.get().getMaxClicks());
        assertEquals(3, byCustom.get().getClickCount());
    }

    @Test
    @DisplayName("Handles null and blank inputs gracefully")
    void handlesNullAndBlankInputs() {
        assertTrue(cacheService.get(null).isEmpty());
        assertTrue(cacheService.get("").isEmpty());
        assertTrue(cacheService.get("   ").isEmpty());

        cacheService.put(null);
        cacheService.put(Url.builder().shortUrl(null).originalUrl("https://a.com").build());
        cacheService.put(Url.builder().shortUrl("   ").originalUrl("https://a.com").build());

        Map<?, ?> rawMap = (Map<?, ?>) ReflectionTestUtils.getField(cacheService, "cache");
        assertNotNull(rawMap);
        assertTrue(rawMap.isEmpty());

        assertDoesNotThrow(() -> cacheService.evict(null, null));
        assertDoesNotThrow(() -> cacheService.evict("", "  "));
    }

    @Test
    @DisplayName("Expires entries past TTL and evicts them lazily on get")
    void expiresEntriesPastTtl() {
        Url url = sampleUrl("ttl001", "ttl-alias");
        cacheService.put(url);

        Map<?, ?> rawMap = (Map<?, ?>) ReflectionTestUtils.getField(cacheService, "cache");
        assertNotNull(rawMap);
        Object entry = rawMap.get("ttl001");
        assertNotNull(entry);

        // Simulate clock moving past TTL without sleeping
        ReflectionTestUtils.setField(entry, "expiresAtMillis", System.currentTimeMillis() - 1_000L);

        assertTrue(cacheService.get("ttl001").isEmpty());
        assertTrue(cacheService.get("ttl-alias").isEmpty());
        assertFalse(rawMap.containsKey("ttl001"));
        assertFalse(rawMap.containsKey("ttl-alias"));
    }

    @Test
    @DisplayName("Evicts both shortUrl and customUrl and supports clear()")
    void evictAndClear() {
        cacheService.put(sampleUrl("s1", "c1"));
        cacheService.put(sampleUrl("s2", null));

        cacheService.evict("s1", "c1");
        assertTrue(cacheService.get("s1").isEmpty());
        assertTrue(cacheService.get("c1").isEmpty());
        assertTrue(cacheService.get("s2").isPresent());

        cacheService.clear();
        assertTrue(cacheService.get("s2").isEmpty());
    }

    @Test
    @DisplayName("Maintains immutable snapshot isolation across put and get")
    void immutableSnapshotIsolation() {
        Url source = sampleUrl("iso123", "iso-alias");
        cacheService.put(source);

        // Mutating original entity after put does not affect cache
        source.setOriginalUrl("https://mutated-source.example");
        source.setClickCount(999);
        source.setIsActive(false);

        Url firstRead = cacheService.get("iso123").orElseThrow();
        assertEquals("https://example.com/docs", firstRead.getOriginalUrl());
        assertEquals(3, firstRead.getClickCount());
        assertTrue(firstRead.getIsActive());

        // Mutating returned snapshot does not affect subsequent reads
        firstRead.setOriginalUrl("https://mutated-reader.example");
        firstRead.setClickCount(777);
        firstRead.setIsActive(false);

        Url secondRead = cacheService.get("iso-alias").orElseThrow();
        assertNotSame(firstRead, secondRead);
        assertEquals("https://example.com/docs", secondRead.getOriginalUrl());
        assertEquals(3, secondRead.getClickCount());
        assertTrue(secondRead.getIsActive());
    }

    @Test
    @DisplayName("Tracks negative cache hits to block 404 DB floods and clears on put/evict")
    void negativeCachePreventsMissFloodAndClearsOnWrite() {
        assertFalse(cacheService.isMissing("nonexistent"));
        cacheService.putMissing("nonexistent");
        assertTrue(cacheService.isMissing("nonexistent"));

        // Creating or putting that alias immediately clears its negative cache marker
        cacheService.put(sampleUrl("nonexistent", "custom-new"));
        assertFalse(cacheService.isMissing("nonexistent"));
        assertTrue(cacheService.get("nonexistent").isPresent());

        cacheService.putMissing("evict-me");
        assertTrue(cacheService.isMissing("evict-me"));
        cacheService.evict("evict-me", null);
        assertFalse(cacheService.isMissing("evict-me"));
    }
}
