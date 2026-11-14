package com.urlshortener;

import com.urlshortener.dto.UnlockRequest;
import com.urlshortener.dto.UnlockResponse;
import com.urlshortener.dto.UrlRequest;
import com.urlshortener.dto.UrlResponse;
import com.urlshortener.entity.User;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.repository.UserRepository;
import com.urlshortener.service.QrCodeService;
import com.urlshortener.service.UrlService;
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

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BackendApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UrlService urlService;

    @Autowired
    private QrCodeService qrCodeService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User testUser;

    @BeforeEach
    void setUp() {
        testUser = userRepository.findByEmail("tester@enterprise.com")
                .orElseGet(() -> userRepository.save(User.builder()
                        .name("Test Engineer")
                        .email("tester@enterprise.com")
                        .password(passwordEncoder.encode("secretPassword123"))
                        .build()));
    }

    @Test
    @DisplayName("Verify QR Code Service generates high-resolution Base64 PNG with custom colors")
    void testQrCodeGeneration() {
        String qrBase64 = qrCodeService.generateQrCodeBase64("https://antigravity.dev", 300, 300, "#4F46E5", "#FFFFFF");
        assertNotNull(qrBase64, "QR code output should not be null");
        assertTrue(qrBase64.startsWith("data:image/png;base64,"), "QR code must be a valid PNG Base64 data URI");
        assertTrue(qrBase64.length() > 500, "QR code image data must contain valid binary length");
    }

