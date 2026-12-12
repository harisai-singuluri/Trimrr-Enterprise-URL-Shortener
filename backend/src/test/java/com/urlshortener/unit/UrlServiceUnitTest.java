package com.urlshortener.unit;

import com.urlshortener.dto.UrlRequest;
import com.urlshortener.dto.UrlResponse;
import com.urlshortener.dto.UrlUpdateRequest;
import com.urlshortener.entity.Url;
import com.urlshortener.entity.User;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ForbiddenException;
import com.urlshortener.exception.ResourceNotFoundException;
import com.urlshortener.repository.UrlRepository;
import com.urlshortener.service.QrCodeService;
import com.urlshortener.service.UrlCacheService;
import com.urlshortener.service.UrlService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UrlServiceUnitTest {

    @Mock
    private UrlRepository urlRepository;

    @Mock
    private QrCodeService qrCodeService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private UrlCacheService urlCacheService;

    @InjectMocks
    private UrlService urlService;

    private User owner;
    private User stranger;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(urlService, "frontendUrl", "https://trimrr.test/");
        owner = User.builder().id(1L).email("owner@trimrr.test").name("Owner").build();
        stranger = User.builder().id(2L).email("stranger@trimrr.test").name("Stranger").build();
    }

    private void stubQrDefaults() {
        when(qrCodeService.normalizeHexColor(any(), anyString())).thenAnswer(inv -> {
            String hex = inv.getArgument(0);
            String fallback = inv.getArgument(1);
            return (hex == null || hex.isBlank()) ? fallback : hex.trim();
        });
        when(qrCodeService.generateQrCodeBase64(anyString(), eq(300), eq(300), anyString(), anyString()))
                .thenReturn("data:image/png;base64,MOCK_QR");
    }

    @Test
    @DisplayName("createUrl uses custom alias, normalizes https://, encodes password, generates QR, and caches")
    void createUrlWithCustomAliasAndHttpsNormalization() {
        stubQrDefaults();
        when(urlRepository.existsByCustomUrl("launch-day")).thenReturn(false);
        when(urlRepository.existsByShortUrl("launch-day")).thenReturn(false);
        when(passwordEncoder.encode("vault123")).thenReturn("$2a$vault");
        when(urlRepository.save(any(Url.class))).thenAnswer(inv -> {
            Url u = inv.getArgument(0);
            u.setId(100L);
            return u;
        });

        UrlRequest request = UrlRequest.builder()
                .title("  Launch Link  ")
                .originalUrl("example.com/product?id=7")
                .customUrl("  launch-day  ")
                .password(" vault123 ")
                .maxClicks(25)
                .expiresAt(LocalDateTime.now(ZoneOffset.UTC).plusDays(3))
                .qrForegroundColor("#112233")
                .qrBackgroundColor("#FFFFFF")
                .build();

        UrlResponse response = urlService.createUrl(request, owner);

        assertEquals("Launch Link", response.getTitle());
        assertEquals("https://example.com/product?id=7", response.getOriginalUrl());
        assertEquals("launch-day", response.getShortUrl());
        assertEquals("launch-day", response.getCustomUrl());
        assertTrue(response.getHasPassword());
        assertEquals("data:image/png;base64,MOCK_QR", response.getQrCode());

        verify(qrCodeService).generateQrCodeBase64("https://trimrr.test/launch-day", 300, 300, "#112233", "#FFFFFF");
        verify(urlCacheService).put(any(Url.class));
    }

    @Test
    @DisplayName("createUrl generates 6-char random short code when customUrl is omitted")
    void createUrlGeneratesShortCode() {
        stubQrDefaults();
        when(urlRepository.existsByShortUrl(anyString())).thenReturn(false);
        when(urlRepository.save(any(Url.class))).thenAnswer(inv -> {
            Url u = inv.getArgument(0);
            u.setId(101L);
            return u;
        });

        UrlRequest request = UrlRequest.builder()
                .title("Random Code")
                .originalUrl("http://legacy.example.com/page")
                .build();

        UrlResponse response = urlService.createUrl(request, owner);

        assertNotNull(response.getShortUrl());
        assertEquals(6, response.getShortUrl().length());
        assertNull(response.getCustomUrl());
        assertEquals("http://legacy.example.com/page", response.getOriginalUrl());
        verify(qrCodeService).generateQrCodeBase64(eq("https://trimrr.test/" + response.getShortUrl()), eq(300), eq(300), eq("#0F172A"), eq("#FFFFFF"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"auth", "dashboard", "qr-studio", "DASHBOARD", "api", "unlock"})
    @DisplayName("createUrl rejects reserved platform aliases")
    void createUrlRejectsReservedAliases(String reserved) {
        UrlRequest request = UrlRequest.builder()
                .title("Reserved")
                .originalUrl("https://example.com")
                .customUrl(reserved)
                .build();

        assertThrows(BadRequestException.class, () -> urlService.createUrl(request, owner));
        verify(urlRepository, never()).save(any());
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "javascript:alert(1)",
            "JaVaScRiPt:alert(document.cookie)",
            "data:text/html,<script>alert(1)</script>",
            "vbscript:msgbox(1)",
            "file:///etc/passwd",
            "https://example.com/\nheader-injection",
            "   "
    })
    @DisplayName("createUrl rejects javascript:, data:, vbscript:, file:, control chars, and blank URLs")
    void createUrlRejectsDangerousProtocols(String dangerousUrl) {
        UrlRequest request = UrlRequest.builder()
                .title("Dangerous")
                .originalUrl(dangerousUrl)
                .build();

        assertThrows(BadRequestException.class, () -> urlService.createUrl(request, owner));
        verify(urlRepository, never()).save(any());
    }

    @Test
    @DisplayName("updateUrl enforces ownership with ForbiddenException and ResourceNotFoundException")
    void updateUrlEnforcesOwnership() {
        Url existing = Url.builder()
                .id(55L)
                .title("Owner Link")
                .originalUrl("https://example.com")
                .shortUrl("own055")
                .user(owner)
                .build();

        when(urlRepository.findById(55L)).thenReturn(Optional.of(existing));
        when(urlRepository.findById(999L)).thenReturn(Optional.empty());

        UrlUpdateRequest update = UrlUpdateRequest.builder().title("Hijack").build();
        assertThrows(ForbiddenException.class, () -> urlService.updateUrl(55L, update, stranger.getId()));
        assertThrows(ResourceNotFoundException.class, () -> urlService.updateUrl(999L, update, owner.getId()));
        verify(urlRepository, never()).save(any());
    }

}
