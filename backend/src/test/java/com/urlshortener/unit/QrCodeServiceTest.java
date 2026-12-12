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

}
