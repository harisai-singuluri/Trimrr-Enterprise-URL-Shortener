package com.urlshortener.service;

import com.urlshortener.dto.UrlRequest;
import com.urlshortener.dto.UrlResponse;
import com.urlshortener.entity.Url;
import com.urlshortener.entity.User;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ResourceNotFoundException;
import com.urlshortener.repository.UrlRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

@Service
public class UrlService {

    private final UrlRepository urlRepository;
    private final QrCodeService qrCodeService;
    private final PasswordEncoder passwordEncoder;
    private final Random random = new Random();

    @org.springframework.beans.factory.annotation.Value("${app.frontend-url:https://trimrr-urlshortner.vercel.app}")
    private String frontendUrl;

    public UrlService(UrlRepository urlRepository,
                      QrCodeService qrCodeService,
                      PasswordEncoder passwordEncoder) {
        this.urlRepository = urlRepository;
        this.qrCodeService = qrCodeService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UrlResponse createUrl(UrlRequest request, User user) {
        String shortCode;
        if (request.getCustomUrl() != null && !request.getCustomUrl().trim().isEmpty()) {
            String customUrl = request.getCustomUrl().trim();
            if (urlRepository.existsByCustomUrl(customUrl) || urlRepository.existsByShortUrl(customUrl)) {
                throw new BadRequestException("Custom alias is already in use. Please choose another.");
            }
            shortCode = customUrl;
        } else {
            shortCode = generateRandomShortCode();
        }

        String fgColor = request.getQrForegroundColor() != null && !request.getQrForegroundColor().isBlank()
                ? request.getQrForegroundColor().trim()
                : "#0F172A";
        String bgColor = request.getQrBackgroundColor() != null && !request.getQrBackgroundColor().isBlank()
                ? request.getQrBackgroundColor().trim()
                : "#FFFFFF";

        // Target URL encoded in the QR code (pointing to the live short URL)
        String baseUrl = (frontendUrl != null && !frontendUrl.isBlank()) ? frontendUrl.trim() : "https://trimrr-urlshortner.vercel.app";
        if (baseUrl.endsWith("/")) {
            baseUrl = baseUrl.substring(0, baseUrl.length() - 1);
        }
        String redirectTargetUrl = baseUrl + "/" + shortCode;
        String qrCodeBase64 = qrCodeService.generateQrCodeBase64(redirectTargetUrl, 300, 300, fgColor, bgColor);

        String encodedPassword = null;
        if (request.getPassword() != null && !request.getPassword().trim().isEmpty()) {
            encodedPassword = passwordEncoder.encode(request.getPassword().trim());
        }

        String originalUrl = request.getOriginalUrl().trim();
        if (!originalUrl.startsWith("http://") && !originalUrl.startsWith("https://")) {
            originalUrl = "https://" + originalUrl;
        }

        Url url = Url.builder()
                .title(request.getTitle())
                .originalUrl(originalUrl)
                .shortUrl(shortCode)
                .customUrl(request.getCustomUrl() != null && !request.getCustomUrl().trim().isEmpty() ? request.getCustomUrl().trim() : null)
                .qrCode(qrCodeBase64)
                .qrForegroundColor(fgColor)
                .qrBackgroundColor(bgColor)
                .password(encodedPassword)
                .maxClicks(request.getMaxClicks() != null && request.getMaxClicks() > 0 ? request.getMaxClicks() : null)
                .expiresAt(request.getExpiresAt())
                .user(user)
                .isActive(true)
                .clickCount(0)
                .build();

        Url savedUrl = urlRepository.save(url);
        return mapToResponse(savedUrl);
    }

    @Transactional(readOnly = true)
    public List<UrlResponse> getUserUrls(Long userId) {
        return urlRepository.findAllByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UrlResponse getUrlDetails(Long id, Long userId) {
        Url url = urlRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Short URL not found"));
        if (!url.getUser().getId().equals(userId)) {
            throw new BadRequestException("You do not have permission to view this URL's details");
        }
        return mapToResponse(url);
    }

    @Transactional
    public Url resolveUrl(String code) {
        Url url = urlRepository.findByShortUrlOrCustomUrl(code)
                .orElseThrow(() -> new ResourceNotFoundException("Short URL not found"));

