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

}
