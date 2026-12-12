package com.urlshortener;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.urlshortener.dto.UrlRequest;
import com.urlshortener.dto.UrlResponse;
import com.urlshortener.entity.Url;
import com.urlshortener.entity.User;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ForbiddenException;
import com.urlshortener.repository.ClickRepository;
import com.urlshortener.repository.UrlRepository;
import com.urlshortener.repository.UserRepository;
import com.urlshortener.security.RateLimitingFilter;
import com.urlshortener.service.ClickService;
import com.urlshortener.service.QrCodeService;
import com.urlshortener.service.UrlCacheService;
import com.urlshortener.service.UrlService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.endsWith;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BackendApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UrlService urlService;

    @Autowired
    private ClickService clickService;

    @Autowired
    private QrCodeService qrCodeService;

    @Autowired
    private UrlCacheService urlCacheService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UrlRepository urlRepository;

    @Autowired
    private ClickRepository clickRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private RateLimitingFilter rateLimitingFilter;

    private User testUser;
    private User otherUser;

    @BeforeEach
    void setUp() {
        rateLimitingFilter.reset();

        testUser = userRepository.findByEmail("tester@enterprise.com")
                .orElseGet(() -> userRepository.save(User.builder()
                        .name("Test Engineer")
                        .email("tester@enterprise.com")
                        .password(passwordEncoder.encode("secretPassword123"))
                        .build()));

        otherUser = userRepository.findByEmail("other@enterprise.com")
                .orElseGet(() -> userRepository.save(User.builder()
                        .name("Other Engineer")
                        .email("other@enterprise.com")
                        .password(passwordEncoder.encode("otherSecret123"))
                        .build()));
    }

    @AfterEach
    void tearDown() {
        rateLimitingFilter.reset();
    }

    private String loginAndGetJwt(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    @DisplayName("Verify QR Code Service generates Base64 PNG and rejects invalid hex colors")
    void testQrCodeGenerationAndValidation() {
        String qrBase64 = qrCodeService.generateQrCodeBase64("https://antigravity.dev", 300, 300, "#4F46E5", "#FFFFFF");
        assertNotNull(qrBase64);
        assertTrue(qrBase64.startsWith("data:image/png;base64,"));
        assertTrue(qrBase64.length() > 500);

        assertThrows(BadRequestException.class, () ->
                qrCodeService.generateQrCodeBase64("https://antigravity.dev", 300, 300, "not-hex", "#FFFFFF"));
    }

    @Test
    @DisplayName("Verify Password Shield sets encrypted passcode, blocks wrong password, and claims burner click")
    void testPasswordShieldSecurity() {
        UrlRequest request = UrlRequest.builder()
                .title("Financial Confidential Sheet")
                .originalUrl("https://enterprise.internal/confidential-doc")
                .password("VaultSecret99")
                .maxClicks(1)
                .build();

        UrlResponse created = urlService.createUrl(request, testUser);
        assertTrue(created.getHasPassword());

        // Wrong password must NOT consume the burner click
        assertThrows(BadRequestException.class, () ->
                urlService.verifyPasswordAndResolve(created.getShortUrl(), "WrongPassword"));

        // Correct unlock password succeeds and claims the single burner click
        Url resolved = urlService.verifyPasswordAndResolve(created.getShortUrl(), "VaultSecret99");
        assertEquals("https://enterprise.internal/confidential-doc", resolved.getOriginalUrl());

        // Second unlock attempt must fail because maxClicks=1 was atomically exhausted
        assertThrows(BadRequestException.class, () ->
                urlService.verifyPasswordAndResolve(created.getShortUrl(), "VaultSecret99"));
    }

    @Test
    @DisplayName("Verify Burner Links enforce atomic single-use under concurrent traffic")
    void testConcurrentBurnerLinkAtomicSingleUse() throws Exception {
        UrlRequest request = UrlRequest.builder()
                .title("Concurrent Burner Token")
                .originalUrl("https://example.com/atomic-secret")
                .maxClicks(1)
                .build();

        UrlResponse created = urlService.createUrl(request, testUser);
        int threadCount = 16;
        ExecutorService pool = Executors.newFixedThreadPool(threadCount);
        CountDownLatch ready = new CountDownLatch(threadCount);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger(0);
        AtomicInteger rejections = new AtomicInteger(0);

        List<Callable<Void>> tasks = new ArrayList<>();
        for (int i = 0; i < threadCount; i++) {
            tasks.add(() -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                try {
                    Url resolved = urlService.resolveUrl(created.getShortUrl());
                    urlService.incrementClick(resolved);
                    successes.incrementAndGet();
                } catch (BadRequestException ex) {
                    rejections.incrementAndGet();
                }
                return null;
            });
        }

        List<Future<Void>> futures = new ArrayList<>();
        for (Callable<Void> task : tasks) {
            futures.add(pool.submit(task));
        }
        assertTrue(ready.await(5, TimeUnit.SECONDS));
        start.countDown();

        for (Future<Void> future : futures) {
            future.get(10, TimeUnit.SECONDS);
        }
        pool.shutdown();

        assertEquals(1, successes.get(), "Exactly one concurrent visitor should claim a single-use burner link");
        assertEquals(threadCount - 1, rejections.get(), "All remaining concurrent visitors must be rejected");

        Url persisted = urlRepository.findById(created.getId()).orElseThrow();
        assertEquals(1, persisted.getClickCount());
        assertFalse(persisted.getIsActive());
    }

    @Test
    @DisplayName("Verify /r/{code} increments clickCount exactly once (no double counting)")
    void testRedirectDoesNotDoubleCountClicks() throws Exception {
        UrlResponse created = urlService.createUrl(UrlRequest.builder()
                .title("Single Count Redirect")
                .originalUrl("https://example.com/single-count")
                .build(), testUser);

        mockMvc.perform(get("/r/" + created.getShortUrl())
                        .header("User-Agent", "Mozilla/5.0 Chrome/125.0"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "https://example.com/single-count"));

        // Wait briefly for @Async click analytics row insertion
        long deadline = System.currentTimeMillis() + 3000;
        while (System.currentTimeMillis() < deadline
                && clickRepository.findAllByUrlIdOrderByCreatedAtDesc(created.getId()).isEmpty()) {
            Thread.sleep(50);
        }

        Url persisted = urlRepository.findById(created.getId()).orElseThrow();
        assertEquals(1, persisted.getClickCount(), "/r/{code} must increment clickCount exactly once");
        assertEquals(1, clickRepository.findAllByUrlIdOrderByCreatedAtDesc(created.getId()).size());
    }

    @Test
    @DisplayName("Verify Timeline expiration parses ISO UTC Z payload, serializes UTC Z, and rejects past dates")
    void testTimelineExpirationUtcHandling() throws Exception {
        String jwt = loginAndGetJwt("tester@enterprise.com", "secretPassword123");

        String futurePayload = """
                {
                  "title": "Future UTC Link",
                  "originalUrl": "https://example.com/future",
                  "expiresAt": "2030-12-12T09:30:00.000Z"
                }
                """;

        mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(futurePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiresAt").value("2030-12-12T09:30:00Z"))
                .andExpect(jsonPath("$.expiresAt", endsWith("Z")));

        String pastPayload = """
                {
                  "title": "Past UTC Link",
                  "originalUrl": "https://example.com/past",
                  "expiresAt": "2020-01-01T00:00:00.000Z"
                }
                """;

        mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(pastPayload))
                .andExpect(status().isBadRequest());

        // Verify expired link persisted in DB is rejected at resolve time against UTC clock
        Url expiredUrl = urlRepository.save(Url.builder()
                .title("Already Expired")
                .originalUrl("https://example.com/expired")
                .shortUrl("expUT1")
                .expiresAt(LocalDateTime.now(ZoneOffset.UTC).minusMinutes(5))
                .user(testUser)
                .isActive(true)
                .clickCount(0)
                .build());
        urlCacheService.evict(expiredUrl.getShortUrl(), null);

        assertThrows(BadRequestException.class, () -> urlService.resolveUrl("expUT1"));
    }

    @Test
    @DisplayName("Verify reserved alias and dangerous javascript:/data: URL protocols are rejected")
    void testReservedAliasAndDangerousProtocolsRejected() throws Exception {
        String jwt = loginAndGetJwt("tester@enterprise.com", "secretPassword123");

        // Reserved SPA/backend aliases
        for (String reserved : List.of("dashboard", "api", "unlock", "qr-studio")) {
            mockMvc.perform(post("/api/urls")
                            .header("Authorization", "Bearer " + jwt)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"title\":\"Reserved\",\"originalUrl\":\"https://example.com\",\"customUrl\":\"" + reserved + "\"}"))
                    .andExpect(status().isBadRequest());
        }

        // Dangerous protocols
        for (String dangerous : List.of(
                "javascript:alert(1)",
                "JaVaScRiPt:alert(document.cookie)",
                "data:text/html,<script>alert(1)</script>",
                "vbscript:msgbox(1)",
                "file:///etc/passwd")) {
            mockMvc.perform(post("/api/urls")
                            .header("Authorization", "Bearer " + jwt)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"title\":\"XSS\",\"originalUrl\":\"" + dangerous + "\"}"))
                    .andExpect(status().isBadRequest());
        }
    }

    @Test
    @DisplayName("Verify case-insensitive signup/login normalization and duplicate email blocking")
    void testCaseInsensitiveAuthAndDuplicateBlocking() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Case User\",\"email\":\"  CaseUser@Enterprise.COM  \",\"password\":\"secret123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("caseuser@enterprise.com"));

        // Duplicate registration with different casing must fail with 400
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Case User 2\",\"email\":\"CASEUSER@enterprise.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isBadRequest());

        // Login with mixed casing succeeds
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"CASEUSER@ENTERPRISE.COM\",\"password\":\"secret123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.user.email").value("caseuser@enterprise.com"));
    }

    @Test
    @DisplayName("Verify cross-user ownership guard returns 403 Forbidden across URLs and Clicks")
    void testCrossUserOwnershipGuardReturns403() throws Exception {
        UrlResponse ownerUrl = urlService.createUrl(UrlRequest.builder()
                .title("Owner Private Link")
                .originalUrl("https://example.com/private")
                .build(), testUser);

        String attackerJwt = loginAndGetJwt("other@enterprise.com", "otherSecret123");

        mockMvc.perform(get("/api/urls/" + ownerUrl.getId())
                        .header("Authorization", "Bearer " + attackerJwt))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/urls/" + ownerUrl.getId())
                        .header("Authorization", "Bearer " + attackerJwt))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/urls/" + ownerUrl.getId() + "/status?isActive=false")
                        .header("Authorization", "Bearer " + attackerJwt))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/clicks/url/" + ownerUrl.getId())
                        .header("Authorization", "Bearer " + attackerJwt))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/clicks/urls?ids=" + ownerUrl.getId())
                        .header("Authorization", "Bearer " + attackerJwt))
                .andExpect(status().isForbidden());

        assertThrows(ForbiddenException.class, () ->
                clickService.getClicksForUrls(List.of(ownerUrl.getId()), otherUser.getId()));
    }

    @Test
    @DisplayName("Verify Login with unregistered email returns 401 and security headers are present")
    void testLoginWithUnregisteredEmail() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"singuluriharisai143@gmail.com\",\"password\":\"mypassword\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(jsonPath("$.message").value("Invalid email or password. If you haven't created an account yet, please click 'Create Account' first or use Demo Login."));
    }

    @Test
    @DisplayName("Verify Demo account can log in successfully and receive JWT")
    void testDemoLoginSuccess() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"demo@trimrr.com\",\"password\":\"password123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.user.email").value("demo@trimrr.com"));
    }

    @Test
    @DisplayName("Verify RateLimitingFilter blocks auth brute-force at 31st request with HTTP 429")
    void testAuthRateLimiting() throws Exception {
        String isolatedIp = "203.0.113.77";
        for (int i = 0; i < 30; i++) {
            mockMvc.perform(post("/api/auth/login")
                            .header("X-Forwarded-For", isolatedIp)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"nobody@trimrr.com\",\"password\":\"wrongpass\"}"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string("X-RateLimit-Limit", "30"));
        }

        mockMvc.perform(post("/api/auth/login")
                        .header("X-Forwarded-For", isolatedIp)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"nobody@trimrr.com\",\"password\":\"wrongpass\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("X-RateLimit-Remaining", "0"))
                .andExpect(jsonPath("$.message").value("Too many requests. Please wait a moment and try again."));
    }
}
