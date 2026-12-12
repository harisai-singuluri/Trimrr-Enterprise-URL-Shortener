package com.urlshortener.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.urlshortener.security.RateLimitingFilter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Integration tests verifying strict authentication, authorization,
 * CORS, input validation, H2 console lockdown, and HTTP security headers.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityAndAuthorizationIntegrationTest {

    private static final String ALLOWED_ORIGIN = "https://trimrr-urlshortner.vercel.app";
    private static final String UNTRUSTED_ORIGIN = "https://evil.example.com";
    private static final AtomicInteger IP_SEQUENCE = new AtomicInteger(1);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RateLimitingFilter rateLimitingFilter;

    private String clientIp;

    @BeforeEach
    void setUp() {
        rateLimitingFilter.reset();
        int octet = (IP_SEQUENCE.getAndIncrement() % 250) + 1;
        this.clientIp = "198.51.100." + octet;
    }

    @AfterEach
    void tearDown() {
        rateLimitingFilter.reset();
    }

    @Test
    @DisplayName("Protected endpoints reject missing, empty Bearer, malformed, and tampered JWTs with 401 JSON")
    void protectedEndpointsRejectAllInvalidAuthenticationModes() throws Exception {
        String validJwt = registerAndLogin("tamper-base");
        String tamperedJwt = tamperJwtSignature(validJwt);

        List<String> invalidAuthHeaders = List.of(
                "",                          // No Authorization header
                "Bearer ",                   // Empty Bearer token
                "Bearer not.a.valid.jwt",    // Malformed token
                "Bearer " + tamperedJwt      // Valid JWT structure with tampered signature
        );

        for (Supplier<MockHttpServletRequestBuilder> endpointFactory : protectedEndpoints()) {
            for (String authHeader : invalidAuthHeaders) {
                MockHttpServletRequestBuilder request = endpointFactory.get()
                        .header("X-Forwarded-For", clientIp);
                if (!authHeader.isEmpty()) {
                    request.header("Authorization", authHeader);
                }
                assertUnauthorizedJson(request);
            }
        }
    }

    @Test
    @DisplayName("GET /h2-console/ is blocked with 401 JSON when spring.h2.console.enabled is false")
    void h2ConsoleIsBlockedInDefaultTestProfile() throws Exception {
        assertUnauthorizedJson(get("/h2-console/")
                .header("X-Forwarded-For", clientIp));

        assertUnauthorizedJson(get("/h2-console/login.do")
                .header("X-Forwarded-For", clientIp));
    }

    @ParameterizedTest(name = "Multipart register rejects {3}")
    @CsvSource({
            "Valid User, valid.shortpass@example.com, 12345, Password must be between 6 and 200 characters",
            "Valid User, not-an-email, StrongPass123, Email should be valid",
            "A, short.name@example.com, StrongPass123, Name must be between 2 and 50 characters"
    })
    @DisplayName("Multipart POST /api/auth/register rejects short password, invalid email, and short name with 400 JSON")
    void multipartRegisterRejectsInvalidFields(String name, String email, String password, String expectedMessage)
            throws Exception {
        mockMvc.perform(multipart("/api/auth/register")
                        .param("name", name)
                        .param("email", email)
                        .param("password", password)
                        .header("X-Forwarded-For", clientIp))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message", containsString(expectedMessage)));
    }

    @Test
    @DisplayName("CORS rejects untrusted external origins and allows configured Vercel frontend origin")
    void corsEnforcesOriginAllowlist() throws Exception {
        // Untrusted origin preflight and actual request must be rejected
        mockMvc.perform(options("/api/urls")
                        .header("Origin", UNTRUSTED_ORIGIN)
                        .header("Access-Control-Request-Method", "GET")
                        .header("X-Forwarded-For", clientIp))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));

        mockMvc.perform(get("/api/health")
                        .header("Origin", UNTRUSTED_ORIGIN)
                        .header("X-Forwarded-For", clientIp))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));

        // Allowed frontend origin preflight and actual request must succeed with CORS headers
        mockMvc.perform(options("/api/urls")
                        .header("Origin", ALLOWED_ORIGIN)
                        .header("Access-Control-Request-Method", "GET")
                        .header("X-Forwarded-For", clientIp))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", ALLOWED_ORIGIN))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

        mockMvc.perform(get("/api/health")
                        .header("Origin", ALLOWED_ORIGIN)
                        .header("X-Forwarded-For", clientIp))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", ALLOWED_ORIGIN))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));
    }

    @Test
    @DisplayName("API responses include strict HTTP security headers")
    void apiResponsesIncludeSecurityHeaders() throws Exception {
        String jwt = registerAndLogin("headers-user");

        mockMvc.perform(get("/api/health")
                        .header("X-Forwarded-For", clientIp))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(header().string("Permissions-Policy", "camera=(), microphone=(), geolocation=()"))
                .andExpect(header().string("X-Frame-Options", "SAMEORIGIN"));

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + jwt)
                        .header("X-Forwarded-For", clientIp))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(header().string("Permissions-Policy", "camera=(), microphone=(), geolocation=()"))
                .andExpect(header().string("X-Frame-Options", "SAMEORIGIN"));
    }

    private List<Supplier<MockHttpServletRequestBuilder>> protectedEndpoints() {
        return List.of(
                () -> get("/api/auth/me"),
                () -> get("/api/urls"),
                () -> post("/api/urls")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"originalUrl\":\"https://example.com\",\"title\":\"Test\"}"),
                () -> get("/api/urls/1"),
                () -> put("/api/urls/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Updated\"}"),
                () -> put("/api/urls/1/status").param("isActive", "false"),
                () -> delete("/api/urls/1"),
                () -> get("/api/clicks/url/1"),
                () -> get("/api/clicks/urls").param("ids", "1")
        );
    }

    private void assertUnauthorizedJson(MockHttpServletRequestBuilder request) throws Exception {
        mockMvc.perform(request)
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").isString());
    }

    private String registerAndLogin(String prefix) throws Exception {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        String email = prefix + "." + unique + "@example.com";
        String password = "SecurePassword123";

        mockMvc.perform(post("/api/auth/register")
                        .header("X-Forwarded-For", clientIp)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Security Test User",
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(email, password)))
                .andExpect(status().isOk());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .header("X-Forwarded-For", clientIp)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .get("token").asText();
    }

    private String tamperJwtSignature(String jwt) {
        int lastDot = jwt.lastIndexOf('.');
        String prefix = jwt.substring(0, lastDot + 1);
        String signature = jwt.substring(lastDot + 1);
        char lastChar = signature.charAt(signature.length() - 1);
        char alteredChar = lastChar == 'A' ? 'B' : 'A';
        return prefix + signature.substring(0, signature.length() - 1) + alteredChar;
    }
}
