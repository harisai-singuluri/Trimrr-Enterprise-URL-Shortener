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

}
