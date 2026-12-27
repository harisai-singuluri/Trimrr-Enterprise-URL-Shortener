package com.urlshortener.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.urlshortener.security.RateLimitingFilter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UrlControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RateLimitingFilter rateLimitingFilter;

    @BeforeEach
    void setUp() {
        rateLimitingFilter.reset();
    }

    @AfterEach
    void tearDown() {
        rateLimitingFilter.reset();
    }

    private String registerAndLogin(String prefix) throws Exception {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        String email = prefix + "." + unique + "@example.com";
        String password = "SecurePassword123";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "URL Test User",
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

        return objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .get("token").asText();
    }

    @Test
    @DisplayName("Full URL CRUD + update + status toggle + delete lifecycle")
    void fullUrlCrudAndUpdateLifecycle() throws Exception {
        String jwt = registerAndLogin("crud-owner");
        String customAlias = "crud-" + UUID.randomUUID().toString().substring(0, 8);

        // 1. Create URL
        MvcResult createResult = mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Initial Launch Link",
                                  "originalUrl": "https://example.com/v1",
                                  "customUrl": "%s",
                                  "qrForegroundColor": "#0F172A",
                                  "qrBackgroundColor": "#FFFFFF"
                                }
                                """.formatted(customAlias)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.title").value("Initial Launch Link"))
                .andExpect(jsonPath("$.originalUrl").value("https://example.com/v1"))
                .andExpect(jsonPath("$.shortUrl").value(customAlias))
                .andExpect(jsonPath("$.customUrl").value(customAlias))
                .andExpect(jsonPath("$.isActive").value(true))
                .andExpect(jsonPath("$.clickCount").value(0))
                .andExpect(jsonPath("$.qrCode", startsWith("data:image/png;base64,")))
                .andReturn();

        JsonNode created = objectMapper.readTree(createResult.getResponse().getContentAsString());
        long urlId = created.get("id").asLong();
        String initialQr = created.get("qrCode").asText();

        // 2. List user URLs
        mockMvc.perform(get("/api/urls")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem((int) urlId)));

        // 3. Get single URL details
        mockMvc.perform(get("/api/urls/" + urlId)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(urlId))
                .andExpect(jsonPath("$.title").value("Initial Launch Link"));

        // 4. Update URL (title, destination URL, future UTC expiresAt, maxClicks, QR colors)
        MvcResult updateResult = mockMvc.perform(put("/api/urls/" + urlId)
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Updated Launch Link",
                                  "originalUrl": "https://example.com/v2/updated",
                                  "expiresAt": "2032-08-20T15:45:00.000Z",
                                  "maxClicks": 25,
                                  "qrForegroundColor": "#4F46E5",
                                  "qrBackgroundColor": "#F8FAFC"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(urlId))
                .andExpect(jsonPath("$.title").value("Updated Launch Link"))
                .andExpect(jsonPath("$.originalUrl").value("https://example.com/v2/updated"))
                .andExpect(jsonPath("$.expiresAt").value("2032-08-20T15:45:00Z"))
                .andExpect(jsonPath("$.expiresAt", endsWith("Z")))
                .andExpect(jsonPath("$.maxClicks").value(25))
                .andExpect(jsonPath("$.qrForegroundColor").value("#4F46E5"))
                .andExpect(jsonPath("$.qrBackgroundColor").value("#F8FAFC"))
                .andExpect(jsonPath("$.qrCode", startsWith("data:image/png;base64,")))
                .andReturn();

        String updatedQr = objectMapper.readTree(updateResult.getResponse().getContentAsString())
                .get("qrCode").asText();
        assertNotEquals(initialQr, updatedQr, "QR code should be regenerated when QR colors change");

        // 5. Pause and reactivate URL via /status
        mockMvc.perform(put("/api/urls/" + urlId + "/status?isActive=false")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isActive").value(false));

        mockMvc.perform(put("/api/urls/" + urlId + "/status?isActive=true")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isActive").value(true));

        // 6. Delete URL and confirm 404 afterward
        mockMvc.perform(delete("/api/urls/" + urlId)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/urls/" + urlId)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("Cross-user authorization isolation returns HTTP 403 Forbidden on GET/PUT/DELETE/status")
    void crossUserAuthorizationIsolationReturns403() throws Exception {
        String ownerJwt = registerAndLogin("url-owner");
        String attackerJwt = registerAndLogin("url-attacker");

        MvcResult created = mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + ownerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Owner Secret Link",
                                  "originalUrl": "https://example.com/private-resource"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();

        long urlId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/urls/" + urlId)
                        .header("Authorization", "Bearer " + attackerJwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(put("/api/urls/" + urlId)
                        .header("Authorization", "Bearer " + attackerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Hijacked\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(put("/api/urls/" + urlId + "/status?isActive=false")
                        .header("Authorization", "Bearer " + attackerJwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(delete("/api/urls/" + urlId)
                        .header("Authorization", "Bearer " + attackerJwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("Reserved custom aliases and unsafe URL schemes are rejected with HTTP 400")
    void reservedAliasAndUnsafeUrlSchemesRejected() throws Exception {
        String jwt = registerAndLogin("url-validation");

        for (String reserved : List.of("dashboard", "auth", "api", "unlock")) {
            mockMvc.perform(post("/api/urls")
                            .header("Authorization", "Bearer " + jwt)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "title": "Reserved Test",
                                      "originalUrl": "https://example.com",
                                      "customUrl": "%s"
                                    }
                                    """.formatted(reserved)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status").value(400));
        }

        for (String unsafeUrl : List.of(
                "javascript:alert(1)",
                "data:text/html,<script>alert(1)</script>",
                "vbscript:msgbox(1)",
                "file:///etc/passwd")) {
            mockMvc.perform(post("/api/urls")
                            .header("Authorization", "Bearer " + jwt)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "title": "Unsafe URL Test",
                                      "originalUrl": "%s"
                                    }
                                    """.formatted(unsafeUrl)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status").value(400));
        }
    }

    @Test
    @DisplayName("GET /api/urls/preview-qr generates valid Base64 PNG with requested size and ECC")
    void previewQrReturnsValidBase64Png() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/urls/preview-qr")
                        .param("text", "https://trimrr.dev/qr-preview")
                        .param("size", "250")
                        .param("ecc", "H"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.qrCode", startsWith("data:image/png;base64,")))
                .andReturn();

        String qrDataUri = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("qrCode").asText();
        String base64Payload = qrDataUri.substring("data:image/png;base64,".length());
        byte[] pngBytes = Base64.getDecoder().decode(base64Payload);

        // Verify PNG magic header: 89 50 4E 47 0D 0A 1A 0A
        assertEquals((byte) 0x89, pngBytes[0]);
        assertEquals((byte) 0x50, pngBytes[1]);
        assertEquals((byte) 0x4E, pngBytes[2]);
        assertEquals((byte) 0x47, pngBytes[3]);

        BufferedImage decodedImage = ImageIO.read(new ByteArrayInputStream(pngBytes));
        assertNotNull(decodedImage, "Decoded Base64 payload must be a readable PNG image");
        assertEquals(250, decodedImage.getWidth());
        assertEquals(250, decodedImage.getHeight());
    }

    @Test
    @DisplayName("Malformed JSON payload returns HTTP 400 via HttpMessageNotReadableException")
    void malformedJsonBodyReturnsHttp400() throws Exception {
        String jwt = registerAndLogin("malformed-json");

        mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\": \"Broken Payload\", \"originalUrl\": "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Malformed request payload or invalid date/value format."));
    }

    @Test
    @DisplayName("DELETE /api/urls/{id} cascades and removes click analytics rows cleanly")
    void deleteUrlRemovesRecordedClicksWithoutFkViolation() throws Exception {
        String jwt = registerAndLogin("cascade-delete");

        MvcResult createdResult = mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Tracked Delete Target",
                                  "originalUrl": "https://example.com/tracked"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();

        long urlId = objectMapper.readTree(createdResult.getResponse().getContentAsString())
                .get("id").asLong();

        mockMvc.perform(post("/api/clicks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "urlId": %d,
                                  "device": "desktop",
                                  "browser": "Chrome",
                                  "os": "macOS"
                                }
                                """.formatted(urlId)))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/urls/" + urlId)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/urls/" + urlId)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isNotFound());
    }
}
