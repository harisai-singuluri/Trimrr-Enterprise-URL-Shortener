package com.urlshortener.unit;

import com.urlshortener.dto.UrlRequest;
import com.urlshortener.dto.UrlResponse;
import com.urlshortener.dto.UrlUpdateRequest;
import com.urlshortener.entity.Url;
import com.urlshortener.entity.User;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ForbiddenException;
import com.urlshortener.exception.ResourceNotFoundException;
import com.urlshortener.repository.ClickRepository;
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
    private ClickRepository clickRepository;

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
        verify(urlCacheService).evict("launch-day", "launch-day");
        verify(urlCacheService, never()).put(any(Url.class));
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
        verify(urlCacheService).put(any(Url.class));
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

    @Test
    @DisplayName("updateUrl regenerates QR code ONLY when QR colors change or QR is missing")
    void updateUrlSelectiveQrRegeneration() {
        Url existing = Url.builder()
                .id(70L)
                .title("Old Title")
                .originalUrl("https://example.com/1")
                .shortUrl("sel070")
                .qrCode("data:image/png;base64,EXISTING_QR")
                .qrForegroundColor("#0F172A")
                .qrBackgroundColor("#FFFFFF")
                .isActive(true)
                .clickCount(0)
                .user(owner)
                .build();

        when(urlRepository.findById(70L)).thenReturn(Optional.of(existing));
        when(urlRepository.save(any(Url.class))).thenAnswer(inv -> inv.getArgument(0));
        when(qrCodeService.normalizeHexColor(anyString(), anyString())).thenAnswer(inv -> inv.getArgument(0));

        // Same colors -> no QR regeneration
        UrlUpdateRequest titleOnlyUpdate = UrlUpdateRequest.builder()
                .title("New Title")
                .qrForegroundColor("#0f172a")
                .qrBackgroundColor("#ffffff")
                .build();

        UrlResponse unchangedQr = urlService.updateUrl(70L, titleOnlyUpdate, owner.getId());
        assertEquals("data:image/png;base64,EXISTING_QR", unchangedQr.getQrCode());
        verify(qrCodeService, never()).generateQrCodeBase64(anyString(), anyInt(), anyInt(), anyString(), anyString());

        // Changed foreground color -> regenerates QR and evicts cache
        when(qrCodeService.generateQrCodeBase64("https://trimrr.test/sel070", 300, 300, "#4F46E5", "#FFFFFF"))
                .thenReturn("data:image/png;base64,NEW_INDIGO_QR");

        UrlUpdateRequest colorChangeUpdate = UrlUpdateRequest.builder()
                .qrForegroundColor("#4F46E5")
                .build();

        UrlResponse updatedQr = urlService.updateUrl(70L, colorChangeUpdate, owner.getId());
        assertEquals("data:image/png;base64,NEW_INDIGO_QR", updatedQr.getQrCode());
        verify(qrCodeService, times(1)).generateQrCodeBase64("https://trimrr.test/sel070", 300, 300, "#4F46E5", "#FFFFFF");
        verify(urlCacheService, times(2)).evict("sel070", null);
    }

    @Test
    @DisplayName("updateUrl reactivates exhausted burner link when maxClicks is raised above clickCount")
    void updateUrlReactivatesOnRaisedMaxClicks() {
        Url exhausted = Url.builder()
                .id(71L)
                .title("Burner")
                .originalUrl("https://example.com/burner")
                .shortUrl("brn071")
                .qrCode("data:image/png;base64,QR")
                .qrForegroundColor("#0F172A")
                .qrBackgroundColor("#FFFFFF")
                .maxClicks(5)
                .clickCount(5)
                .isActive(false)
                .user(owner)
                .build();

        when(urlRepository.findById(71L)).thenReturn(Optional.of(exhausted));
        when(urlRepository.save(any(Url.class))).thenAnswer(inv -> inv.getArgument(0));

        UrlResponse response = urlService.updateUrl(71L, UrlUpdateRequest.builder().maxClicks(10).build(), owner.getId());

        assertTrue(response.getIsActive());
        assertEquals(10, response.getMaxClicks());
        assertFalse(response.getIsExpired());
    }

    @Test
    @DisplayName("deleteUrl and toggleUrlStatus enforce ownership and evict cache for owner")
    void deleteAndToggleEnforceOwnership() {
        Url owned = Url.builder()
                .id(80L)
                .title("Owned")
                .originalUrl("https://example.com")
                .shortUrl("sh80")
                .customUrl("cu80")
                .qrCode("data:image/png;base64,QR")
                .isActive(true)
                .clickCount(0)
                .user(owner)
                .build();

        when(urlRepository.findById(80L)).thenReturn(Optional.of(owned));
        when(urlRepository.save(any(Url.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThrows(ForbiddenException.class, () -> urlService.deleteUrl(80L, stranger.getId()));
        assertThrows(ForbiddenException.class, () -> urlService.toggleUrlStatus(80L, false, stranger.getId()));

        UrlResponse toggled = urlService.toggleUrlStatus(80L, false, owner.getId());
        assertFalse(toggled.getIsActive());
        verify(urlCacheService).evict("sh80", "cu80");

        urlService.deleteUrl(80L, owner.getId());
        verify(urlCacheService, times(2)).evict("sh80", "cu80");
        verify(clickRepository).deleteAllByUrlId(80L);
        verify(urlRepository).delete(owned);
    }

    @Test
    @DisplayName("resolveUrl uses cache hit without DB query and evicts/deactivates expired links")
    void resolveUrlCacheHitAndExpirationHandling() {
        Url activeCached = Url.builder()
                .id(90L)
                .originalUrl("https://example.com/fast")
                .shortUrl("fast90")
                .isActive(true)
                .clickCount(1)
                .build();
        when(urlCacheService.get("fast90")).thenReturn(Optional.of(activeCached));

        Url resolved = urlService.resolveUrl("fast90");
        assertEquals("https://example.com/fast", resolved.getOriginalUrl());
        verify(urlRepository, never()).findByShortUrlOrCustomUrl(anyString());

        Url expired = Url.builder()
                .id(91L)
                .originalUrl("https://example.com/old")
                .shortUrl("old91")
                .customUrl("old-alias")
                .isActive(true)
                .expiresAt(LocalDateTime.now(ZoneOffset.UTC).minusMinutes(2))
                .clickCount(0)
                .build();
        when(urlCacheService.get("old91")).thenReturn(Optional.empty());
        when(urlRepository.findByShortUrlOrCustomUrl("old91")).thenReturn(Optional.of(expired));

        assertThrows(BadRequestException.class, () -> urlService.resolveUrl("old91"));
        verify(urlCacheService).evict("old91", "old-alias");
        verify(urlRepository).deactivateUrl(91L);
    }

    @Test
    @DisplayName("verifyPasswordAndResolve blocks wrong password without consuming click")
    void verifyPasswordAndResolveBlocksWrongPassword() {
        Url protectedUrl = Url.builder()
                .id(92L)
                .originalUrl("https://example.com/secret")
                .shortUrl("sec92")
                .password("$2a$encoded")
                .maxClicks(1)
                .clickCount(0)
                .isActive(true)
                .build();

        when(urlCacheService.get("sec92")).thenReturn(Optional.of(protectedUrl));
        when(urlRepository.findByShortUrlOrCustomUrl("sec92")).thenReturn(Optional.of(protectedUrl));
        when(passwordEncoder.matches("wrong", "$2a$encoded")).thenReturn(false);

        assertThrows(BadRequestException.class, () -> urlService.verifyPasswordAndResolve("sec92", "wrong"));
        verify(urlRepository, never()).claimBurnerClickAtomic(anyLong());
        verify(urlCacheService).evict("sec92", null);

        when(passwordEncoder.matches("right", "$2a$encoded")).thenReturn(true);
        when(urlRepository.claimBurnerClickAtomic(92L)).thenReturn(1);

        Url unlocked = urlService.verifyPasswordAndResolve("sec92", "right");
        assertEquals(1, unlocked.getClickCount());
        assertFalse(unlocked.getIsActive());
        verify(urlCacheService, times(3)).evict("sec92", null);
    }

    @Test
    @DisplayName("resolveUrl bypasses and evicts cache whenever maxClicks is configured")
    void resolveUrlBypassesCacheWhenMaxClicksConfigured() {
        Url burner = Url.builder()
                .id(95L)
                .originalUrl("https://example.com/five-click")
                .shortUrl("five95")
                .customUrl("alias95")
                .maxClicks(5)
                .clickCount(4)
                .isActive(true)
                .build();

        when(urlCacheService.get("alias95")).thenReturn(Optional.of(burner));
        when(urlRepository.findByShortUrlOrCustomUrl("alias95")).thenReturn(Optional.of(burner));

        Url resolved = urlService.resolveUrl("alias95");

        assertEquals(4, resolved.getClickCount());
        verify(urlCacheService).evict("five95", "alias95");
        verify(urlRepository).findByShortUrlOrCustomUrl("alias95");
        verify(urlCacheService, never()).put(any());
    }

    @Test
    @DisplayName("resolveUrl short-circuits on negative cache hit and caches missing short codes")
    void resolveUrlUsesNegativeCacheForUnknownCodes() {
        when(urlCacheService.isMissing("ghost99")).thenReturn(true);
        assertThrows(ResourceNotFoundException.class, () -> urlService.resolveUrl("ghost99"));
        verify(urlRepository, never()).findByShortUrlOrCustomUrl("ghost99");

        when(urlCacheService.isMissing("fresh404")).thenReturn(false);
        when(urlCacheService.get("fresh404")).thenReturn(Optional.empty());
        when(urlRepository.findByShortUrlOrCustomUrl("fresh404")).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> urlService.resolveUrl("fresh404"));
        verify(urlCacheService).putMissing("fresh404");
    }
}
