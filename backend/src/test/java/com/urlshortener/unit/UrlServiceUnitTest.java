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

}
