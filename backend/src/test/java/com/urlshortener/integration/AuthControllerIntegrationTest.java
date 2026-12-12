package com.urlshortener.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.urlshortener.security.RateLimitingFilter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RateLimitingFilter rateLimitingFilter;

    @Value("${app.upload.dir}")
    private String uploadDir;

    private final List<Path> uploadedFilesToCleanup = new ArrayList<>();

    @BeforeEach
    void setUp() {
        rateLimitingFilter.reset();
    }

    @AfterEach
    void tearDown() throws Exception {
        rateLimitingFilter.reset();
        for (Path path : uploadedFilesToCleanup) {
            Files.deleteIfExists(path);
        }
        uploadedFilesToCleanup.clear();
    }

    @Test
    @DisplayName("POST /api/auth/register (JSON) creates user with normalized email and default avatar")
    void registerViaJsonSucceeds() throws Exception {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        String rawEmail = "  Json.User." + unique + "@Example.COM  ";
        String expectedEmail = ("json.user." + unique + "@example.com");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "  JSON Test User  ",
                                  "email": "%s",
                                  "password": "StrongPassword123"
                                }
                                """.formatted(rawEmail)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.email").value(expectedEmail))
                .andExpect(jsonPath("$.name").value("JSON Test User"))
                .andExpect(jsonPath("$.role").value("authenticated"))
                .andExpect(jsonPath("$.profilePic", startsWith("https://api.dicebear.com/")));
    }

    @Test
    @DisplayName("POST /api/auth/register (Multipart) accepts .png avatar and rejects .svg upload")
    void registerViaMultipartUploadsPngAndRejectsSvg() throws Exception {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        byte[] pngBytes = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
        MockMultipartFile pngFile = new MockMultipartFile(
                "profilePic",
                "avatar.png",
                "image/png",
                pngBytes
        );

        MvcResult result = mockMvc.perform(multipart("/api/auth/register")
                        .file(pngFile)
                        .param("name", "Multipart User")
                        .param("email", "mp-png-" + unique + "@example.com")
                        .param("password", "StrongPassword123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("mp-png-" + unique + "@example.com"))
                .andExpect(jsonPath("$.profilePic", matchesPattern("^/uploads/dp-[a-f0-9-]+\\.png$")))
                .andReturn();

        String profilePicPath = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("profilePic").asText();
        String fileName = profilePicPath.substring("/uploads/".length());
        Path storedFile = Paths.get(uploadDir).toAbsolutePath().normalize().resolve(fileName);
        uploadedFilesToCleanup.add(storedFile);
        assertTrue(Files.exists(storedFile), "Uploaded PNG should be saved under configured upload directory");

        // Verify uploaded avatar is served publicly
        mockMvc.perform(get(profilePicPath))
                .andExpect(status().isOk());

        // Reject .svg upload with HTTP 400
        MockMultipartFile svgFile = new MockMultipartFile(
                "profilePic",
                "malicious.svg",
                "image/svg+xml",
                "<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>"
                        .getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/auth/register")
                        .file(svgFile)
                        .param("name", "SVG Attacker")
                        .param("email", "mp-svg-" + unique + "@example.com")
                        .param("password", "StrongPassword123"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString("Unsupported image format")));
    }

    @Test
    @DisplayName("POST /api/auth/register rejects case-insensitive duplicate email with HTTP 400")
    void registerRejectsCaseInsensitiveDuplicateEmail() throws Exception {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        String email = "DupCheck." + unique + "@Enterprise.com";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "First Account",
                                  "email": "%s",
                                  "password": "password123"
                                }
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email.toLowerCase()));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Duplicate Account",
                                  "email": "  %s  ",
                                  "password": "password123"
                                }
                                """.formatted(email.toUpperCase())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Email is already registered!"));
    }

    @Test
    @DisplayName("POST /api/auth/login succeeds with uppercase/whitespace email and returns 401 JSON on wrong password")
    void loginWithNormalizedEmailAndWrongPasswordHandling() throws Exception {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        String email = "login.user." + unique + "@example.com";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Login Tester",
                                  "email": "%s",
                                  "password": "CorrectPassword99"
                                }
                                """.formatted(email)))
                .andExpect(status().isOk());

        // Login with uppercase and surrounding whitespace succeeds
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "  %s  ",
                                  "password": "CorrectPassword99"
                                }
                                """.formatted(email.toUpperCase())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.name").value("Login Tester"));

        // Wrong password returns HTTP 401 JSON
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "WrongPassword11"
                                }
                                """.formatted(email)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").isString());
    }

    @Test
    @DisplayName("GET /api/auth/me returns 401 for unauthenticated/invalid token and 200 for valid Bearer JWT")
    void meEndpointAuthEnforcementAndProfileFetch() throws Exception {
        // Unauthenticated
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"));

        // Invalid Bearer token
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"));

        // Register & login to obtain valid Bearer JWT
        String unique = UUID.randomUUID().toString().substring(0, 8);
        String email = "me.user." + unique + "@example.com";

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Me Profile User",
                                  "email": "%s",
                                  "password": "ValidPassword123"
                                }
                                """.formatted(email)))
                .andExpect(status().isOk());

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "ValidPassword123"
                                }
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String jwt = loginJson.get("token").asText();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.name").value("Me Profile User"))
                .andExpect(jsonPath("$.role").value("authenticated"));
    }

    @Test
    @DisplayName("Input validation errors on register and login return HTTP 400 with field errors map")
    void inputValidationErrorsReturnFieldErrorsMap() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "A",
                                  "email": "not-an-email",
                                  "password": "123"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Validation Error"))
                .andExpect(jsonPath("$.message").value("Input validation failed"))
                .andExpect(jsonPath("$.errors.name").value("Name must be between 2 and 50 characters"))
                .andExpect(jsonPath("$.errors.email").value("Email should be valid"))
                .andExpect(jsonPath("$.errors.password").value("Password must be between 6 and 200 characters"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "bad-email",
                                  "password": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Validation Error"))
                .andExpect(jsonPath("$.errors.email").isString())
                .andExpect(jsonPath("$.errors.password").isString());
    }
}
