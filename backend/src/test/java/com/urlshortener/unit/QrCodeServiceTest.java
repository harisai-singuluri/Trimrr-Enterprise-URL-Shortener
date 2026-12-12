package com.urlshortener.unit;

import com.urlshortener.exception.BadRequestException;
import com.urlshortener.service.QrCodeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class QrCodeServiceTest {

    private static final String PNG_PREFIX = "data:image/png;base64,";
    private QrCodeService qrCodeService;

    @BeforeEach
    void setUp() {
        qrCodeService = new QrCodeService();
    }

    private BufferedImage decodePng(String dataUri) throws IOException {
        assertNotNull(dataUri);
        assertTrue(dataUri.startsWith(PNG_PREFIX), "Expected Base64 PNG data URI");
        byte[] bytes = Base64.getDecoder().decode(dataUri.substring(PNG_PREFIX.length()));
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(bytes));
        assertNotNull(image, "Decoded PNG image should not be null");
        return image;
    }

    @Test
    @DisplayName("Generates valid PNG with default colors and custom 6-char hex colors")
    void generatesQrWithDefaultAndCustomHexColors() throws IOException {
        String defaultQr = qrCodeService.generateQrCodeBase64("https://trimrr.io/abc", 300, 300);
        BufferedImage defaultImg = decodePng(defaultQr);
        assertEquals(300, defaultImg.getWidth());
        assertEquals(300, defaultImg.getHeight());

        String customQr = qrCodeService.generateQrCodeBase64("https://trimrr.io/abc", 280, 280, "#4F46E5", "#F8FAFC");
        BufferedImage customImg = decodePng(customQr);
        assertEquals(280, customImg.getWidth());
        assertEquals(280, customImg.getHeight());
        assertNotEquals(defaultQr, customQr);
    }

    @Test
    @DisplayName("Supports 8-char ARGB hex colors and whitespace-padded lowercase hex")
    void supports8CharArgbHexColors() throws IOException {
        String qr = qrCodeService.generateQrCodeBase64(
                "https://trimrr.io/argb", 200, 200, "  #ff112233  ", "#80FFFFFF", "M"
        );
        BufferedImage img = decodePng(qr);
        assertEquals(200, img.getWidth());
        assertEquals(200, img.getHeight());
        assertEquals("#ff112233", qrCodeService.normalizeHexColor("  #ff112233  ", "#0F172A"));
    }

    @Test
    @DisplayName("Clamps width and height to [150, 1024]")
    void clampsDimensionsToMinAndMax() throws IOException {
        BufferedImage tooSmall = decodePng(qrCodeService.generateQrCodeBase64("https://trimrr.io/min", 10, -50));
        assertEquals(150, tooSmall.getWidth());
        assertEquals(150, tooSmall.getHeight());

        BufferedImage tooLarge = decodePng(qrCodeService.generateQrCodeBase64("https://trimrr.io/max", 2500, 1500));
        assertEquals(1024, tooLarge.getWidth());
        assertEquals(1024, tooLarge.getHeight());
    }

    @ParameterizedTest
    @ValueSource(strings = {"L", "M", "Q", "H", "l", "q", "  h  ", ""})
    @DisplayName("Accepts valid ECC levels (L, M, Q, H) case-insensitively and blank default")
    void acceptsValidEccLevels(String ecc) throws IOException {
        String qr = qrCodeService.generateQrCodeBase64("https://trimrr.io/ecc", 200, 200, "#0F172A", "#FFFFFF", ecc);
        BufferedImage img = decodePng(qr);
        assertEquals(200, img.getWidth());
    }

    @ParameterizedTest
    @ValueSource(strings = {"X", "HIGH", "LOW", "1", "MM"})
    @DisplayName("Rejects invalid ECC levels with BadRequestException")
    void rejectsInvalidEccLevels(String ecc) {
        assertThrows(BadRequestException.class, () ->
                qrCodeService.generateQrCodeBase64("https://trimrr.io/bad-ecc", 200, 200, "#0F172A", "#FFFFFF", ecc));
    }

    @ParameterizedTest
    @ValueSource(strings = {"0F172A", "#12345", "#1234567", "#GGGGGG", "red", "#123456789"})
    @DisplayName("Rejects malformed hex colors with BadRequestException")
    void rejectsInvalidHexColors(String badHex) {
        assertThrows(BadRequestException.class, () ->
                qrCodeService.normalizeHexColor(badHex, "#0F172A"));
        assertThrows(BadRequestException.class, () ->
                qrCodeService.generateQrCodeBase64("https://trimrr.io/bad-hex", 200, 200, badHex, "#FFFFFF"));
    }

    @Test
    @DisplayName("Normalizes null or blank hex color to default")
    void normalizesBlankHexToDefault() {
        assertEquals("#0F172A", qrCodeService.normalizeHexColor(null, "#0F172A"));
        assertEquals("#FFFFFF", qrCodeService.normalizeHexColor("   ", "#FFFFFF"));
    }

    @Test
    @DisplayName("Rejects null, blank, and oversized (>2048 chars) QR text")
    void rejectsBlankAndOversizedText() {
        assertThrows(BadRequestException.class, () ->
                qrCodeService.generateQrCodeBase64(null, 300, 300));
        assertThrows(BadRequestException.class, () ->
                qrCodeService.generateQrCodeBase64("   ", 300, 300));

        String oversized = "a".repeat(2049);
        assertThrows(BadRequestException.class, () ->
                qrCodeService.generateQrCodeBase64(oversized, 300, 300));

        String boundary = "a".repeat(2048);
        assertDoesNotThrow(() ->
                qrCodeService.generateQrCodeBase64(boundary, 200, 200));
    }
}
