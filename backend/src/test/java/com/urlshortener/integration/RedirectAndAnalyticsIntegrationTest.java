package com.urlshortener.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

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

}
