package com.urlshortener.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.MultiFormatReader;
import com.google.zxing.client.j2se.BufferedImageLuminanceSource;
import com.google.zxing.common.HybridBinarizer;
import com.urlshortener.entity.Click;
import com.urlshortener.entity.Url;
import com.urlshortener.entity.User;
import com.urlshortener.repository.ClickRepository;
import com.urlshortener.repository.UrlRepository;
import com.urlshortener.repository.UserRepository;
import com.urlshortener.security.RateLimitingFilter;
import com.urlshortener.service.UrlCacheService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RedirectAndAnalyticsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UrlRepository urlRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ClickRepository clickRepository;

    @Autowired
    private UrlCacheService urlCacheService;

    @Autowired
    private RateLimitingFilter rateLimitingFilter;

    @Value("${app.frontend-url:https://trimrr-urlshortner.vercel.app}")
    private String frontendUrl;

    private String normalizedFrontendUrl;

    @BeforeEach
    void setUp() {
        rateLimitingFilter.reset();
        String trimmed = (frontendUrl != null && !frontendUrl.isBlank())
                ? frontendUrl.trim()
                : "https://trimrr-urlshortner.vercel.app";
        this.normalizedFrontendUrl = trimmed.endsWith("/")
                ? trimmed.substring(0, trimmed.length() - 1)
                : trimmed;
    }

    @AfterEach
    void tearDown() {
        rateLimitingFilter.reset();
    }

    private record AuthSession(String jwt, Long userId, String email) {}

    private AuthSession registerAndLogin(String prefix) throws Exception {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        String email = prefix + "." + unique + "@example.com";
        String password = "SecurePassword123";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Analytics Tester",
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(email, password)))
                .andExpect(status().isOk());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode json = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        return new AuthSession(
                json.get("token").asText(),
                json.get("user").get("id").asLong(),
                email
        );
    }

    private JsonNode createUrl(String jwt, String title, String originalUrl, String password, Integer maxClicks)
            throws Exception {
        String passwordJson = password != null ? "\"" + password + "\"" : "null";
        String maxClicksJson = maxClicks != null ? String.valueOf(maxClicks) : "null";

        MvcResult result = mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "%s",
                                  "originalUrl": "%s",
                                  "password": %s,
                                  "maxClicks": %s
                                }
                                """.formatted(title, originalUrl, passwordJson, maxClicksJson)))
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private List<Click> awaitClicks(Long urlId, int expectedCount) throws InterruptedException {
        long deadline = System.currentTimeMillis() + 5000;
        List<Click> clicks = clickRepository.findAllByUrlIdOrderByCreatedAtDesc(urlId);
        while (clicks.size() < expectedCount && System.currentTimeMillis() < deadline) {
            Thread.sleep(50);
            clicks = clickRepository.findAllByUrlIdOrderByCreatedAtDesc(urlId);
        }
        return clicks;
    }

    @Test
    @DisplayName("GET /r/{code} returns 302, parses Windows/Chrome, iOS/Safari, Android/mobile UAs, inserts 1 async Click, and increments clickCount by 1")
    void redirectParsesUserAgentsAndRecordsSingleAsyncClick() throws Exception {
        AuthSession owner = registerAndLogin("ua-owner");

        // 1. Windows / Chrome
        JsonNode winLink = createUrl(owner.jwt(), "Windows Target", "https://example.com/win", null, null);
        long winId = winLink.get("id").asLong();
        String winCode = winLink.get("shortUrl").asText();

        mockMvc.perform(get("/r/" + winCode)
                        .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36")
                        .header("Referer", "https://news.ycombinator.com/"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "https://example.com/win"));

        List<Click> winClicks = awaitClicks(winId, 1);
        assertEquals(1, winClicks.size());
        assertEquals("Windows", winClicks.get(0).getOs());
        assertEquals("Chrome", winClicks.get(0).getBrowser());
        assertEquals("desktop", winClicks.get(0).getDevice());
        assertEquals(1, urlRepository.findById(winId).orElseThrow().getClickCount());

        // 2. iOS / Safari
        JsonNode iosLink = createUrl(owner.jwt(), "iOS Target", "https://example.com/ios", null, null);
        long iosId = iosLink.get("id").asLong();
        String iosCode = iosLink.get("shortUrl").asText();

        mockMvc.perform(get("/r/" + iosCode)
                        .header("User-Agent", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "https://example.com/ios"));

        List<Click> iosClicks = awaitClicks(iosId, 1);
        assertEquals(1, iosClicks.size());
        assertEquals("iOS", iosClicks.get(0).getOs());
        assertEquals("Safari", iosClicks.get(0).getBrowser());
        assertEquals("mobile", iosClicks.get(0).getDevice());
        assertEquals(1, urlRepository.findById(iosId).orElseThrow().getClickCount());

        // 3. Android / mobile
        JsonNode androidLink = createUrl(owner.jwt(), "Android Target", "https://example.com/android", null, null);
        long androidId = androidLink.get("id").asLong();
        String androidCode = androidLink.get("shortUrl").asText();

        mockMvc.perform(get("/r/" + androidCode)
                        .header("User-Agent", "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "https://example.com/android"));

        List<Click> androidClicks = awaitClicks(androidId, 1);
        assertEquals(1, androidClicks.size());
        assertEquals("Android", androidClicks.get(0).getOs());
        assertEquals("mobile", androidClicks.get(0).getDevice());
        assertEquals(1, urlRepository.findById(androidId).orElseThrow().getClickCount());
    }

    @Test
    @DisplayName("GET /r/{code} redirects password-protected links to frontendUrl/unlock/{code}")
    void redirectPasswordProtectedLinkGoesToUnlockPage() throws Exception {
        AuthSession owner = registerAndLogin("pw-redirect");
        JsonNode protectedLink = createUrl(owner.jwt(), "Vault Link", "https://example.com/vault", "Secret123", null);
        String code = protectedLink.get("shortUrl").asText();

        mockMvc.perform(get("/r/" + code))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", normalizedFrontendUrl + "/unlock/" + code));
    }

    @Test
    @DisplayName("GET /r/{code} redirects paused or expired links to frontendUrl/?error=...")
    void redirectPausedAndExpiredLinksGoToFrontendError() throws Exception {
        AuthSession owner = registerAndLogin("inactive-redirect");

        // Paused link
        JsonNode pausedLink = createUrl(owner.jwt(), "Paused Link", "https://example.com/paused", null, null);
        long pausedId = pausedLink.get("id").asLong();
        String pausedCode = pausedLink.get("shortUrl").asText();

        mockMvc.perform(put("/api/urls/" + pausedId + "/status?isActive=false")
                        .header("Authorization", "Bearer " + owner.jwt()))
                .andExpect(status().isOk());

        mockMvc.perform(get("/r/" + pausedCode))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", startsWith(normalizedFrontendUrl + "/?error=")));

        // Expired link
        User ownerEntity = userRepository.findById(owner.userId()).orElseThrow();
        String expiredCode = "exp" + UUID.randomUUID().toString().substring(0, 5);
        urlRepository.save(Url.builder()
                .title("Expired Redirect")
                .originalUrl("https://example.com/expired")
                .shortUrl(expiredCode)
                .expiresAt(LocalDateTime.now(ZoneOffset.UTC).minusMinutes(10))
                .user(ownerEntity)
                .isActive(true)
                .clickCount(0)
                .build());
        urlCacheService.evict(expiredCode, null);

        mockMvc.perform(get("/r/" + expiredCode))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", startsWith(normalizedFrontendUrl + "/?error=")));
    }

    @Test
    @DisplayName("POST /api/clicks increments clickCount and enforces burner maxClicks")
    void postClicksIncrementsCountAndEnforcesBurnerMaxClicks() throws Exception {
        AuthSession owner = registerAndLogin("burner-clicks");
        JsonNode burnerLink = createUrl(owner.jwt(), "Two-Use Burner", "https://example.com/burner", null, 2);
        long urlId = burnerLink.get("id").asLong();

        String clickPayload = """
                {
                  "urlId": %d,
                  "city": "San Francisco",
                  "country": "United States",
                  "device": "desktop",
                  "browser": "Chrome",
                  "os": "macOS",
                  "referrer": "https://trimrr.dev"
                }
                """.formatted(urlId);

        // 1st click succeeds
        mockMvc.perform(post("/api/clicks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(clickPayload))
                .andExpect(status().isOk());

        Url afterFirst = urlRepository.findById(urlId).orElseThrow();
        assertEquals(1, afterFirst.getClickCount());
        assertTrue(afterFirst.getIsActive());

        // 2nd click succeeds and exhausts burner limit
        mockMvc.perform(post("/api/clicks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(clickPayload))
                .andExpect(status().isOk());

        Url afterSecond = urlRepository.findById(urlId).orElseThrow();
        assertEquals(2, afterSecond.getClickCount());
        assertFalse(afterSecond.getIsActive());

        // 3rd click rejected with HTTP 400
        mockMvc.perform(post("/api/clicks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(clickPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        assertEquals(2, clickRepository.findAllByUrlIdOrderByCreatedAtDesc(urlId).size());
    }

    @Test
    @DisplayName("GET /api/clicks/url/{urlId} and /api/clicks/urls?ids=... return owner data and enforce 403 across users")
    void clickAnalyticsEndpointsEnforceCrossUser403() throws Exception {
        AuthSession owner = registerAndLogin("clicks-owner");
        AuthSession attacker = registerAndLogin("clicks-attacker");

        JsonNode link = createUrl(owner.jwt(), "Analytics Owned Link", "https://example.com/stats", null, null);
        long urlId = link.get("id").asLong();

        mockMvc.perform(post("/api/clicks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "urlId": %d,
                                  "city": "London",
                                  "country": "UK",
                                  "device": "desktop",
                                  "browser": "Firefox",
                                  "os": "Linux"
                                }
                                """.formatted(urlId)))
                .andExpect(status().isOk());

        // Owner can fetch single and batch click analytics
        mockMvc.perform(get("/api/clicks/url/" + urlId)
                        .header("Authorization", "Bearer " + owner.jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].urlId").value(urlId))
                .andExpect(jsonPath("$[0].city").value("London"));

        mockMvc.perform(get("/api/clicks/urls")
                        .param("ids", String.valueOf(urlId))
                        .header("Authorization", "Bearer " + owner.jwt()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].urlId").value(urlId));

        // Attacker gets HTTP 403 Forbidden
        mockMvc.perform(get("/api/clicks/url/" + urlId)
                        .header("Authorization", "Bearer " + attacker.jwt()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(get("/api/clicks/urls")
                        .param("ids", String.valueOf(urlId))
                        .header("Authorization", "Bearer " + attacker.jwt()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("GET /api/health and /api/health/ready return 200 UP with database=UP")
    void healthAndReadinessEndpointsReturnUp() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("URL Shortener API"))
                .andExpect(jsonPath("$.timestamp").isNumber());

        mockMvc.perform(get("/api/health/ready"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database").value("UP"))
                .andExpect(jsonPath("$.service").value("URL Shortener API"))
                .andExpect(jsonPath("$.timestamp").isNumber());
    }

    @Test
    @DisplayName("RateLimitingFilter returns HTTP 429 with Retry-After and JSON error body on 31st /api/auth/login attempt")
    void rateLimitingBlocks31stLoginAttemptWithRetryAfterAndJsonError() throws Exception {
        String dedicatedIp = "198.51.100.42";

        for (int i = 0; i < 30; i++) {
            mockMvc.perform(post("/api/auth/login")
                            .header("X-Forwarded-For", dedicatedIp)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"ratelimit@example.com\",\"password\":\"wrongpass\"}"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string("X-RateLimit-Limit", "30"))
                    .andExpect(header().string("X-RateLimit-Remaining", String.valueOf(29 - i)));
        }

        mockMvc.perform(post("/api/auth/login")
                        .header("X-Forwarded-For", dedicatedIp)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ratelimit@example.com\",\"password\":\"wrongpass\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("X-RateLimit-Limit", "30"))
                .andExpect(header().string("X-RateLimit-Remaining", "0"))
                .andExpect(header().string("Retry-After", notNullValue()))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.error").value("Too Many Requests"))
                .andExpect(jsonPath("$.message").value("Too many requests. Please wait a moment and try again."))
                .andExpect(jsonPath("$.timestamp").isString());
    }

    @Test
    @DisplayName("QR code and short link stay consistent across a 5-click burner limit and stop together on click 6")
    void qrCodeAndShortLinkStopTogetherAfterFiveClicks() throws Exception {
        AuthSession owner = registerAndLogin("qr-burner-5");
        JsonNode burnerLink = createUrl(owner.jwt(), "Five Click Sync", "https://example.com/five-limit", null, 5);
        long urlId = burnerLink.get("id").asLong();
        String code = burnerLink.get("shortUrl").asText();
        String qrDataUri = burnerLink.get("qrCode").asText();

        assertTrue(qrDataUri.startsWith("data:image/png;base64,"));
        byte[] qrBytes = Base64.getDecoder().decode(qrDataUri.substring("data:image/png;base64,".length()));
        BufferedImage qrImage = ImageIO.read(new ByteArrayInputStream(qrBytes));
        String decodedQrUrl = new MultiFormatReader()
                .decode(new BinaryBitmap(new HybridBinarizer(new BufferedImageLuminanceSource(qrImage))))
                .getText();
        assertEquals(normalizedFrontendUrl + "/" + code, decodedQrUrl);
        String qrShortPath = decodedQrUrl.substring(normalizedFrontendUrl.length() + 1);

        String qrScanClickPayload = """
                {
                  "urlId": %d,
                  "city": "Austin",
                  "country": "United States",
                  "device": "mobile",
                  "browser": "Safari",
                  "os": "iOS",
                  "referrer": ""
                }
                """.formatted(urlId);

        // Clicks 1..3 via QR-scanned frontend route (/api/urls/resolve/{code} + POST /api/clicks)
        for (int i = 0; i < 3; i++) {
            mockMvc.perform(get("/api/urls/resolve/" + qrShortPath))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", containsString("no-store")))
                    .andExpect(jsonPath("$.originalUrl").value("https://example.com/five-limit"));

            mockMvc.perform(post("/api/clicks")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(qrScanClickPayload))
                    .andExpect(status().isOk());
        }

        // Clicks 4..5 via direct backend redirect /r/{code}
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(get("/r/" + code))
                    .andExpect(status().isFound())
                    .andExpect(header().string("Cache-Control", containsString("no-store")))
                    .andExpect(header().string("Location", "https://example.com/five-limit"));
        }

        Url exhausted = urlRepository.findById(urlId).orElseThrow();
        assertEquals(5, exhausted.getClickCount());
        assertFalse(exhausted.getIsActive());

        // Click 6 must fail consistently for BOTH QR resolution/click logging and direct short link redirect
        mockMvc.perform(get("/api/urls/resolve/" + qrShortPath))
                .andExpect(status().isBadRequest())
                .andExpect(header().string("Cache-Control", containsString("no-store")));

        mockMvc.perform(post("/api/clicks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(qrScanClickPayload))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/r/" + code))
                .andExpect(status().isFound())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(header().string("Location", startsWith(normalizedFrontendUrl + "/?error=")));
    }

    @Test
    @DisplayName("High-concurrency stress test: 100 virtual threads on viral link + 40 racing a 5-click burner cap")
    void highConcurrencyVirtualThreadLoadAndBurnerRaceSafety() throws Exception {
        AuthSession owner = registerAndLogin("scale-stress");

        // 1. 100 concurrent virtual-thread requests against a hot cached link
        JsonNode viralLink = createUrl(owner.jwt(), "Viral Campaign", "https://example.com/viral-scale", null, null);
        long viralId = viralLink.get("id").asLong();
        String viralCode = viralLink.get("shortUrl").asText();

        int viralRequests = 100;
        AtomicInteger viralOkCount = new AtomicInteger(0);
        List<Throwable> viralErrors = new CopyOnWriteArrayList<>();
        CountDownLatch viralStart = new CountDownLatch(1);

        try (ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < viralRequests; i++) {
                final int idx = i;
                pool.submit(() -> {
                    try {
                        viralStart.await();
                        MvcResult res = mockMvc.perform(get("/r/" + viralCode)
                                        .header("X-Forwarded-For", "198.51.101." + (idx % 200)))
                                .andExpect(status().isFound())
                                .andReturn();
                        if ("https://example.com/viral-scale".equals(res.getResponse().getHeader("Location"))) {
                            viralOkCount.incrementAndGet();
                        }
                    } catch (Throwable t) {
                        viralErrors.add(t);
                    }
                });
            }
            viralStart.countDown();
            pool.shutdown();
            assertTrue(pool.awaitTermination(30, TimeUnit.SECONDS));
        }

        assertTrue(viralErrors.isEmpty(), "Unexpected errors under 100-thread load: " + viralErrors);
        assertEquals(viralRequests, viralOkCount.get());
        assertEquals(viralRequests, urlRepository.findById(viralId).orElseThrow().getClickCount());

        // 2. 40 concurrent virtual threads racing against a strict 5-click burner limit
        JsonNode burnerLink = createUrl(owner.jwt(), "Concurrent Burner", "https://example.com/burner-race", null, 5);
        long burnerId = burnerLink.get("id").asLong();
        String burnerCode = burnerLink.get("shortUrl").asText();

        int racingThreads = 40;
        AtomicInteger allowedRedirects = new AtomicInteger(0);
        AtomicInteger blockedRedirects = new AtomicInteger(0);
        List<Throwable> burnerErrors = new CopyOnWriteArrayList<>();
        CountDownLatch burnerStart = new CountDownLatch(1);

        try (ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < racingThreads; i++) {
                final int idx = i;
                pool.submit(() -> {
                    try {
                        burnerStart.await();
                        MvcResult res = mockMvc.perform(get("/r/" + burnerCode)
                                        .header("X-Forwarded-For", "198.51.102." + (idx % 200)))
                                .andExpect(status().isFound())
                                .andReturn();
                        String location = res.getResponse().getHeader("Location");
                        if ("https://example.com/burner-race".equals(location)) {
                            allowedRedirects.incrementAndGet();
                        } else if (location != null && location.startsWith(normalizedFrontendUrl + "/?error=")) {
                            blockedRedirects.incrementAndGet();
                        }
                    } catch (Throwable t) {
                        burnerErrors.add(t);
                    }
                });
            }
            burnerStart.countDown();
            pool.shutdown();
            assertTrue(pool.awaitTermination(30, TimeUnit.SECONDS));
        }

        assertTrue(burnerErrors.isEmpty(), "Unexpected errors during burner concurrency race: " + burnerErrors);
        assertEquals(5, allowedRedirects.get());
        assertEquals(racingThreads - 5, blockedRedirects.get());

        Url finalBurner = urlRepository.findById(burnerId).orElseThrow();
        assertEquals(5, finalBurner.getClickCount());
        assertFalse(finalBurner.getIsActive());
    }
}
