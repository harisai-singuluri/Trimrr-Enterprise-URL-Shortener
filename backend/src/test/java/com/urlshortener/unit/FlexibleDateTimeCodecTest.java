package com.urlshortener.unit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.exc.MismatchedInputException;
import com.fasterxml.jackson.databind.module.SimpleModule;
import com.urlshortener.dto.FlexibleLocalDateTimeDeserializer;
import com.urlshortener.dto.UrlRequest;
import com.urlshortener.dto.UrlResponse;
import com.urlshortener.dto.UtcLocalDateTimeSerializer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class FlexibleDateTimeCodecTest {

    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        SimpleModule module = new SimpleModule();
        module.addDeserializer(LocalDateTime.class, new FlexibleLocalDateTimeDeserializer());
        module.addSerializer(LocalDateTime.class, new UtcLocalDateTimeSerializer());
        objectMapper.registerModule(module);
    }

    @Test
    @DisplayName("Deserializes UTC 'Z' ISO-8601 strings to UTC LocalDateTime")
    void deserializesUtcZStrings() throws Exception {
        LocalDateTime withMillis = objectMapper.readValue("\"2026-12-12T09:30:00.000Z\"", LocalDateTime.class);
        assertEquals(LocalDateTime.of(2026, 12, 12, 9, 30, 0), withMillis);

        LocalDateTime withoutMillis = objectMapper.readValue("\"2026-12-12T09:30:00Z\"", LocalDateTime.class);
        assertEquals(LocalDateTime.of(2026, 12, 12, 9, 30, 0), withoutMillis);
    }

    @Test
    @DisplayName("Converts positive and negative offset timestamps (+05:30, -04:00) to UTC")
    void convertsOffsetsToUtc() throws Exception {
        LocalDateTime fromIst = objectMapper.readValue("\"2026-12-12T15:00:00+05:30\"", LocalDateTime.class);
        assertEquals(LocalDateTime.of(2026, 12, 12, 9, 30, 0), fromIst);

        LocalDateTime fromEdtAcrossMidnight = objectMapper.readValue("\"2026-12-12T22:00:00-04:00\"", LocalDateTime.class);
        assertEquals(LocalDateTime.of(2026, 12, 13, 2, 0, 0), fromEdtAcrossMidnight);
    }

    @Test
    @DisplayName("Deserializes plain ISO local date-time strings without offset")
    void deserializesPlainLocalDateTime() throws Exception {
        LocalDateTime plain = objectMapper.readValue("\"2026-12-12T09:30:45\"", LocalDateTime.class);
        assertEquals(LocalDateTime.of(2026, 12, 12, 9, 30, 45), plain);
    }

    @Test
    @DisplayName("Returns null for JSON null and blank strings")
    void returnsNullForNullAndBlank() throws Exception {
        assertNull(objectMapper.readValue("null", LocalDateTime.class));
        assertNull(objectMapper.readValue("\"\"", LocalDateTime.class));
        assertNull(objectMapper.readValue("\"   \"", LocalDateTime.class));
    }

    @Test
    @DisplayName("Rejects malformed strings and non-string JSON tokens")
    void rejectsInvalidStringsAndTokens() {
        assertThrows(MismatchedInputException.class, () ->
                objectMapper.readValue("\"not-a-timestamp\"", LocalDateTime.class));
        assertThrows(MismatchedInputException.class, () ->
                objectMapper.readValue("1734000000", LocalDateTime.class));
        assertThrows(MismatchedInputException.class, () ->
                objectMapper.readValue("true", LocalDateTime.class));
        assertThrows(MismatchedInputException.class, () ->
                objectMapper.readValue("{}", LocalDateTime.class));
    }

    @Test
    @DisplayName("Serializes LocalDateTime as UTC 'Z' ISO string and null as JSON null")
    void serializesUtcLocalDateTime() throws Exception {
        String json = objectMapper.writeValueAsString(LocalDateTime.of(2026, 12, 12, 9, 30, 5));
        assertEquals("\"2026-12-12T09:30:05Z\"", json);

        String nullJson = objectMapper.writeValueAsString((LocalDateTime) null);
        assertEquals("null", nullJson);
    }

    @Test
    @DisplayName("Integrates via Jackson annotations on UrlRequest and UrlResponse with plain ObjectMapper")
    void integratesViaDtoAnnotations() throws Exception {
        ObjectMapper plainMapper = new ObjectMapper();

        String requestJson = """
                {
                  "title": "Offset Test",
                  "originalUrl": "https://example.com",
                  "expiresAt": "2026-12-12T15:00:00+05:30"
                }
                """;
        UrlRequest parsed = plainMapper.readValue(requestJson, UrlRequest.class);
        assertEquals(LocalDateTime.of(2026, 12, 12, 9, 30, 0), parsed.getExpiresAt());

        UrlResponse response = UrlResponse.builder()
                .expiresAt(parsed.getExpiresAt())
                .build();
        String responseJson = plainMapper.writeValueAsString(response);
        assertTrue(responseJson.contains("\"expiresAt\":\"2026-12-12T09:30:00Z\""));
    }
}
