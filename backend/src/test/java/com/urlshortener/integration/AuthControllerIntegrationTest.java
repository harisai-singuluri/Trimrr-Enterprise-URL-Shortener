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

}
