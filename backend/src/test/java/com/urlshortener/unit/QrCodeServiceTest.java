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

}
