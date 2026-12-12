package com.urlshortener.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.client.j2se.MatrixToImageConfig;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import com.urlshortener.exception.BadRequestException;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.util.Base64;
import java.util.EnumMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class QrCodeService {

    private static final Pattern HEX_COLOR_PATTERN = Pattern.compile("^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{8})$");
    private static final int MIN_SIZE = 150;
    private static final int MAX_SIZE = 1024;
    private static final int MAX_TEXT_LENGTH = 2048;
    private static final String DEFAULT_FG_COLOR = "#0F172A";
    private static final String DEFAULT_BG_COLOR = "#FFFFFF";
    private static final String DEFAULT_ECC = "M";

    public String generateQrCodeBase64(String text, int width, int height) {
        return generateQrCodeBase64(text, width, height, DEFAULT_FG_COLOR, DEFAULT_BG_COLOR, DEFAULT_ECC);
    }

    public String generateQrCodeBase64(String text, int width, int height, String foregroundHex, String backgroundHex) {
        return generateQrCodeBase64(text, width, height, foregroundHex, backgroundHex, DEFAULT_ECC);
    }

    public String generateQrCodeBase64(
            String text,
            int width,
            int height,
            String fgHex,
            String bgHex,
            String errorCorrection) {
        if (text == null || text.isBlank()) {
            throw new BadRequestException("QR code content cannot be empty.");
        }
        if (text.length() > MAX_TEXT_LENGTH) {
            throw new BadRequestException("QR code content exceeds maximum length of " + MAX_TEXT_LENGTH + " characters.");
        }

        int clampedWidth = Math.clamp(width, MIN_SIZE, MAX_SIZE);
        int clampedHeight = Math.clamp(height, MIN_SIZE, MAX_SIZE);
        String normalizedFg = normalizeHexColor(fgHex, DEFAULT_FG_COLOR);
        String normalizedBg = normalizeHexColor(bgHex, DEFAULT_BG_COLOR);
        ErrorCorrectionLevel eccLevel = parseErrorCorrection(errorCorrection);

        Map<EncodeHintType, Object> hints = new EnumMap<>(EncodeHintType.class);
        hints.put(EncodeHintType.ERROR_CORRECTION, eccLevel);
        hints.put(EncodeHintType.MARGIN, 1);
        hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");

        try {
            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            BitMatrix bitMatrix = qrCodeWriter.encode(text, BarcodeFormat.QR_CODE, clampedWidth, clampedHeight, hints);

            MatrixToImageConfig config = new MatrixToImageConfig(
                    parseColor(normalizedFg, 0xFF0F172A),
                    parseColor(normalizedBg, 0xFFFFFFFF)
            );

            ByteArrayOutputStream pngOutputStream = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(bitMatrix, "PNG", pngOutputStream, config);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(pngOutputStream.toByteArray());
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Error generating custom QR Code: " + e.getMessage(), e);
        }
    }

    public String normalizeHexColor(String hex, String defaultHex) {
        if (hex == null || hex.isBlank()) {
            return defaultHex;
        }
        String trimmed = hex.trim();
        if (!HEX_COLOR_PATTERN.matcher(trimmed).matches()) {
            throw new BadRequestException("Invalid hex color format '" + trimmed + "'. Expected #RRGGBB or #AARRGGBB.");
        }
        return trimmed;
    }

    private ErrorCorrectionLevel parseErrorCorrection(String errorCorrection) {
        if (errorCorrection == null || errorCorrection.isBlank()) {
            return ErrorCorrectionLevel.M;
        }
        return switch (errorCorrection.trim().toUpperCase(Locale.ROOT)) {
            case "L" -> ErrorCorrectionLevel.L;
            case "M" -> ErrorCorrectionLevel.M;
            case "Q" -> ErrorCorrectionLevel.Q;
            case "H" -> ErrorCorrectionLevel.H;
            default -> throw new BadRequestException("Invalid QR error correction level. Expected L, M, Q, or H.");
        };
    }

    private int parseColor(String hex, int defaultColor) {
        String cleanHex = hex.substring(1);
        if (cleanHex.length() == 6) {
            return 0xFF000000 | (int) Long.parseLong(cleanHex, 16);
        } else if (cleanHex.length() == 8) {
            return (int) Long.parseLong(cleanHex, 16);
        }
        return defaultColor;
    }
}
