package com.urlshortener.unit;

import com.urlshortener.entity.User;
import com.urlshortener.security.CustomUserDetails;
import com.urlshortener.security.JwtTokenProvider;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    private static final String VALID_SECRET = "0123456789abcdef0123456789abcdef"; // 32 bytes
    private static final long ONE_HOUR_MS = 3_600_000L;

    private JwtTokenProvider tokenProvider;

    @BeforeEach
    void setUp() {
        tokenProvider = new JwtTokenProvider(VALID_SECRET, ONE_HOUR_MS);
    }

    private Authentication authForUser(Long id, String email, String name) {
        User user = User.builder()
                .id(id)
                .email(email)
                .name(name)
                .password("encoded")
                .build();
        CustomUserDetails principal = new CustomUserDetails(user);
        return new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
    }

    @Test
    @DisplayName("Rejects blank, null, or <32-byte secrets and non-positive expiration")
    void validatesConstructorArguments() {
        assertThrows(IllegalArgumentException.class, () -> new JwtTokenProvider(null, ONE_HOUR_MS));
        assertThrows(IllegalArgumentException.class, () -> new JwtTokenProvider("   ", ONE_HOUR_MS));
        assertThrows(IllegalArgumentException.class, () -> new JwtTokenProvider("a".repeat(31), ONE_HOUR_MS));
        assertThrows(IllegalArgumentException.class, () -> new JwtTokenProvider(VALID_SECRET, 0L));
        assertThrows(IllegalArgumentException.class, () -> new JwtTokenProvider(VALID_SECRET, -500L));
    }

}
