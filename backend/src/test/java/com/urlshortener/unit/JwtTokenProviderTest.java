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

    @Test
    @DisplayName("Generates valid HS256 JWT with sub, email, name, and jti claims")
    void generatesTokenWithExpectedClaims() {
        Authentication auth = authForUser(99L, "alice@trimrr.io", "Alice");

        String token = tokenProvider.generateToken(auth);
        assertNotNull(token);
        assertTrue(tokenProvider.validateToken(token));
        assertEquals(99L, tokenProvider.getUserIdFromJWT(token));

        Key key = Keys.hmacShaKeyFor(VALID_SECRET.getBytes(StandardCharsets.UTF_8));
        Claims claims = Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token).getBody();

        assertEquals("99", claims.getSubject());
        assertEquals("alice@trimrr.io", claims.get("email", String.class));
        assertEquals("Alice", claims.get("name", String.class));
        assertNotNull(claims.getId());
        assertFalse(claims.getId().isBlank());
        assertNotNull(claims.getIssuedAt());
        assertTrue(claims.getExpiration().after(claims.getIssuedAt()));
    }

    @Test
    @DisplayName("Rejects null or non-CustomUserDetails Authentication on token generation")
    void rejectsInvalidAuthenticationPrincipal() {
        assertThrows(IllegalArgumentException.class, () -> tokenProvider.generateToken(null));

        Authentication stringPrincipalAuth = new UsernamePasswordAuthenticationToken("plain-user", null, List.of());
        assertThrows(IllegalArgumentException.class, () -> tokenProvider.generateToken(stringPrincipalAuth));
    }

    @Test
    @DisplayName("Fails validation when JWT signature is tampered or signed with another key")
    void failsValidationOnTamperedSignature() {
        String token = tokenProvider.generateToken(authForUser(7L, "bob@trimrr.io", "Bob"));

        String[] parts = token.split("\\.");
        assertEquals(3, parts.length);
        // Flip the first character of the signature so actual HMAC bits change (the final base64url char holds padding bits).
        char firstChar = parts[2].charAt(0);
        char flipped = firstChar == 'A' ? 'B' : 'A';
        String tampered = parts[0] + "." + parts[1] + "." + flipped + parts[2].substring(1);

        assertFalse(tokenProvider.validateToken(tampered));

        JwtTokenProvider otherProvider = new JwtTokenProvider("fedcba9876543210fedcba9876543210", ONE_HOUR_MS);
        assertFalse(otherProvider.validateToken(token));
    }

    @Test
    @DisplayName("Fails validation for expired token")
    void failsValidationOnExpiredToken() {
        Key key = Keys.hmacShaKeyFor(VALID_SECRET.getBytes(StandardCharsets.UTF_8));
        Date pastIssue = new Date(System.currentTimeMillis() - 120_000L);
        Date pastExpiry = new Date(System.currentTimeMillis() - 10_000L);

        String expiredToken = Jwts.builder()
                .setSubject("42")
                .setIssuedAt(pastIssue)
                .setExpiration(pastExpiry)
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();

        assertFalse(tokenProvider.validateToken(expiredToken));
    }

    @Test
    @DisplayName("Returns false for blank, null, or malformed tokens")
    void returnsFalseForBlankAndMalformedTokens() {
        assertFalse(tokenProvider.validateToken(null));
        assertFalse(tokenProvider.validateToken(""));
        assertFalse(tokenProvider.validateToken("   "));
        assertFalse(tokenProvider.validateToken("not.a.jwt"));
        assertFalse(tokenProvider.validateToken("abc"));
    }
}
