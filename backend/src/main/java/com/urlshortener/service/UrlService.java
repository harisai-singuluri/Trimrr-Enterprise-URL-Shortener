package com.urlshortener.service;

import com.urlshortener.dto.UrlRequest;
import com.urlshortener.dto.UrlResponse;
import com.urlshortener.dto.UrlUpdateRequest;
import com.urlshortener.entity.Url;
import com.urlshortener.entity.User;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ForbiddenException;
import com.urlshortener.exception.ResourceNotFoundException;
import com.urlshortener.repository.ClickRepository;
import com.urlshortener.repository.UrlRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class UrlService {

    private static final Logger log = LoggerFactory.getLogger(UrlService.class);
    private static final Pattern CUSTOM_ALIAS_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]{3,50}$");
    private static final Pattern SCHEME_PREFIX_PATTERN = Pattern.compile("^[a-zA-Z][a-zA-Z0-9+.-]*:.*");
    private static final Set<String> RESERVED_ALIASES = Set.of(
            "auth", "dashboard", "qr-studio", "features", "unlock", "link",
            "api", "r", "health", "uploads", "swagger-ui", "h2-console", "v3"
    );
    private static final int MAX_CLICKS_LIMIT = 1_000_000;
    private static final String SHORT_CODE_CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

    private final UrlRepository urlRepository;
    private final ClickRepository clickRepository;
    private final QrCodeService qrCodeService;
    private final PasswordEncoder passwordEncoder;
    private final UrlCacheService urlCacheService;
    private final SecureRandom random = new SecureRandom();

    @Value("${app.frontend-url:https://trimrr-urlshortner.vercel.app}")
    private String frontendUrl;

    public UrlService(UrlRepository urlRepository,
                      ClickRepository clickRepository,
                      QrCodeService qrCodeService,
                      PasswordEncoder passwordEncoder,
                      UrlCacheService urlCacheService) {
        this.urlRepository = urlRepository;
        this.clickRepository = clickRepository;
        this.qrCodeService = qrCodeService;
        this.passwordEncoder = passwordEncoder;
        this.urlCacheService = urlCacheService;
    }

    @Transactional
    public UrlResponse createUrl(UrlRequest request, User user) {
        String originalUrl = validateAndNormalizeDestinationUrl(request.getOriginalUrl());

        String customAlias = null;
        String shortCode;
        if (request.getCustomUrl() != null && !request.getCustomUrl().trim().isEmpty()) {
            customAlias = request.getCustomUrl().trim();
            validateCustomAlias(customAlias);
            if (urlRepository.existsByCustomUrl(customAlias) || urlRepository.existsByShortUrl(customAlias)) {
                throw new BadRequestException("Custom alias is already in use. Please choose another.");
            }
            shortCode = customAlias;
        } else {
            shortCode = generateRandomShortCode();
        }

        Integer maxClicks = request.getMaxClicks();
        validateMaxClicks(maxClicks);
        validateFutureExpiration(request.getExpiresAt());

        String fgColor = qrCodeService.normalizeHexColor(request.getQrForegroundColor(), "#0F172A");
        String bgColor = qrCodeService.normalizeHexColor(request.getQrBackgroundColor(), "#FFFFFF");

        String qrCodeBase64 = qrCodeService.generateQrCodeBase64(buildQrTargetUrl(shortCode), 300, 300, fgColor, bgColor);

        String encodedPassword = null;
        if (request.getPassword() != null && !request.getPassword().trim().isEmpty()) {
            encodedPassword = passwordEncoder.encode(request.getPassword().trim());
        }

        Url url = Url.builder()
                .title(request.getTitle().trim())
                .originalUrl(originalUrl)
                .shortUrl(shortCode)
                .customUrl(customAlias)
                .qrCode(qrCodeBase64)
                .qrForegroundColor(fgColor)
                .qrBackgroundColor(bgColor)
                .password(encodedPassword)
                .maxClicks(maxClicks)
                .expiresAt(request.getExpiresAt())
                .user(user)
                .isActive(true)
                .clickCount(0)
                .build();

        Url savedUrl = urlRepository.save(url);
        if (savedUrl.getMaxClicks() == null) {
            urlCacheService.put(savedUrl);
        } else {
            urlCacheService.evict(savedUrl.getShortUrl(), savedUrl.getCustomUrl());
        }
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
        Url url = findOwnedUrl(id, userId, "You do not have permission to view this URL's details");
        return mapToResponse(url);
    }

    @Transactional
    public UrlResponse updateUrl(Long id, UrlUpdateRequest request, Long userId) {
        if (request == null) {
            throw new BadRequestException("Update request cannot be null.");
        }

        Url url = findOwnedUrl(id, userId, "You do not have permission to modify this URL");

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            url.setTitle(request.getTitle().trim());
        }

        if (request.getOriginalUrl() != null && !request.getOriginalUrl().isBlank()) {
            url.setOriginalUrl(validateAndNormalizeDestinationUrl(request.getOriginalUrl()));
        }

        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        int currentClicks = url.getClickCount() != null ? url.getClickCount() : 0;
        boolean wasExpiredByDate = url.getExpiresAt() != null && url.getExpiresAt().isBefore(nowUtc);
        boolean wasExhaustedByClicks = url.getMaxClicks() != null && currentClicks >= url.getMaxClicks();

        if (Boolean.TRUE.equals(request.getClearExpiresAt())) {
            url.setExpiresAt(null);
        } else if (request.getExpiresAt() != null) {
            validateFutureExpiration(request.getExpiresAt());
            url.setExpiresAt(request.getExpiresAt());
        }

        if (Boolean.TRUE.equals(request.getClearMaxClicks())) {
            url.setMaxClicks(null);
        } else if (request.getMaxClicks() != null) {
            validateMaxClicks(request.getMaxClicks());
            url.setMaxClicks(request.getMaxClicks());
        }

        boolean isExpiredNow = (url.getExpiresAt() != null && url.getExpiresAt().isBefore(nowUtc))
                || (url.getMaxClicks() != null && currentClicks >= url.getMaxClicks());

        if (url.getMaxClicks() != null && currentClicks >= url.getMaxClicks()) {
            url.setIsActive(false);
        } else if ((wasExhaustedByClicks || wasExpiredByDate) && !isExpiredNow) {
            url.setIsActive(true);
        }

        String currentFg = url.getQrForegroundColor() != null ? url.getQrForegroundColor() : "#0F172A";
        String currentBg = url.getQrBackgroundColor() != null ? url.getQrBackgroundColor() : "#FFFFFF";
        String nextFg = (request.getQrForegroundColor() != null && !request.getQrForegroundColor().isBlank())
                ? qrCodeService.normalizeHexColor(request.getQrForegroundColor(), "#0F172A")
                : currentFg;
        String nextBg = (request.getQrBackgroundColor() != null && !request.getQrBackgroundColor().isBlank())
                ? qrCodeService.normalizeHexColor(request.getQrBackgroundColor(), "#FFFFFF")
                : currentBg;

        boolean colorsChanged = !nextFg.equalsIgnoreCase(currentFg) || !nextBg.equalsIgnoreCase(currentBg);
        boolean qrMissing = url.getQrCode() == null || url.getQrCode().isBlank();
        if (colorsChanged || qrMissing) {
            url.setQrForegroundColor(nextFg);
            url.setQrBackgroundColor(nextBg);
            url.setQrCode(qrCodeService.generateQrCodeBase64(buildQrTargetUrl(url), 300, 300, nextFg, nextBg));
        }

        Url savedUrl = urlRepository.save(url);
        urlCacheService.evict(savedUrl.getShortUrl(), savedUrl.getCustomUrl());
        return mapToResponse(savedUrl);
    }

    /**
     * Resolves public URL metadata without opening a DB transaction on cache hits
     * so high-RPM redirect traffic does not contend on HikariCP connections.
     */
    public Url resolveUrl(String code) {
        if (urlCacheService.isMissing(code)) {
            throw new ResourceNotFoundException("Short URL not found");
        }

        Optional<Url> cached = urlCacheService.get(code);
        boolean fromCache = cached.isPresent();
        Url url;
        if (fromCache && cached.get().getMaxClicks() == null) {
            url = cached.get();
        } else {
            if (fromCache) {
                urlCacheService.evict(cached.get().getShortUrl(), cached.get().getCustomUrl());
                fromCache = false;
            }
            url = urlRepository.findByShortUrlOrCustomUrl(code)
                    .orElseThrow(() -> {
                        urlCacheService.putMissing(code);
                        return new ResourceNotFoundException("Short URL not found");
                    });
        }

        if (!Boolean.TRUE.equals(url.getIsActive())) {
            urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
            throw new BadRequestException("This link has been deactivated or reached its usage limit.");
        }

        if (url.getExpiresAt() != null && url.getExpiresAt().isBefore(LocalDateTime.now(ZoneOffset.UTC))) {
            urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
            urlRepository.deactivateUrl(url.getId());
            throw new BadRequestException("This link has expired.");
        }

        if (url.getMaxClicks() != null && url.getClickCount() >= url.getMaxClicks()) {
            urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
            urlRepository.deactivateUrl(url.getId());
            throw new BadRequestException("This burner link reached its maximum click limit and has self-destructed.");
        }

        if (!fromCache && url.getMaxClicks() == null) {
            urlCacheService.put(url);
        }
        return url;
    }

    @Transactional
    public Url verifyPasswordAndResolve(String code, String rawPassword) {
        Url url = resolveUrl(code);

        if (url.getPassword() != null && !url.getPassword().isBlank()) {
            if (rawPassword == null || !passwordEncoder.matches(rawPassword, url.getPassword())) {
                throw new BadRequestException("Incorrect password for this protected link.");
            }
        }

        return incrementClick(url);
    }

    @Transactional
    public Url incrementClick(Url url) {
        int updated = url.getMaxClicks() != null
                ? urlRepository.claimBurnerClickAtomic(url.getId())
                : urlRepository.incrementClickCountAtomic(url.getId());

        if (updated == 0) {
            urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
            throw new BadRequestException("This burner link reached its maximum click limit and has self-destructed.");
        }

        int newCount = (url.getClickCount() == null ? 0 : url.getClickCount()) + 1;
        url.setClickCount(newCount);
        if (url.getMaxClicks() != null) {
            if (newCount >= url.getMaxClicks()) {
                url.setIsActive(false);
            }
            // Evict burner links on every click so subsequent resolves observe exact DB state
            urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
        }
        return url;
    }

    @Transactional
    public void deleteUrl(Long id, Long userId) {
        Url url = findOwnedUrl(id, userId, "You do not have permission to delete this URL");
        urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
        clickRepository.deleteAllByUrlId(id);
        urlRepository.delete(url);
    }

    @Transactional
    public UrlResponse toggleUrlStatus(Long id, Boolean isActive, Long userId) {
        Url url = findOwnedUrl(id, userId, "You do not have permission to modify this URL");
        url.setIsActive(Boolean.TRUE.equals(isActive));
        Url savedUrl = urlRepository.save(url);
        urlCacheService.evict(savedUrl.getShortUrl(), savedUrl.getCustomUrl());
        return mapToResponse(savedUrl);
    }

    private Url findOwnedUrl(Long id, Long userId, String forbiddenMessage) {
        Url url = urlRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Short URL not found"));
        if (!url.getUser().getId().equals(userId)) {
            throw new ForbiddenException(forbiddenMessage);
        }
        return url;
    }

    private void validateMaxClicks(Integer maxClicks) {
        if (maxClicks != null && (maxClicks < 1 || maxClicks > MAX_CLICKS_LIMIT)) {
            throw new BadRequestException("Click limit must be between 1 and " + MAX_CLICKS_LIMIT + ".");
        }
    }

    private void validateFutureExpiration(LocalDateTime expiresAt) {
        if (expiresAt != null && !expiresAt.isAfter(LocalDateTime.now(ZoneOffset.UTC))) {
            throw new BadRequestException("Expiration date must be in the future.");
        }
    }

    private void validateCustomAlias(String alias) {
        if (!CUSTOM_ALIAS_PATTERN.matcher(alias).matches()) {
            throw new BadRequestException("Custom alias must be 3-50 characters and contain only letters, numbers, hyphens, or underscores.");
        }
        if (RESERVED_ALIASES.contains(alias.toLowerCase(Locale.ROOT))) {
            throw new BadRequestException("This alias is reserved by the platform. Please choose another.");
        }
    }

    private String validateAndNormalizeDestinationUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            throw new BadRequestException("Original URL is required.");
        }
        String trimmed = rawUrl.trim();
        if (trimmed.indexOf('\r') >= 0 || trimmed.indexOf('\n') >= 0 || trimmed.indexOf('\0') >= 0) {
            throw new BadRequestException("Invalid characters in destination URL.");
        }

        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (SCHEME_PREFIX_PATTERN.matcher(lower).matches()
                && !lower.startsWith("http://")
                && !lower.startsWith("https://")) {
            throw new BadRequestException("Only http:// and https:// destination URLs are allowed.");
        }

        String candidate = (lower.startsWith("http://") || lower.startsWith("https://"))
                ? trimmed
                : "https://" + trimmed;

        if (candidate.length() > 2048) {
            throw new BadRequestException("Destination URL exceeds maximum length of 2048 characters.");
        }

        try {
            URI uri = URI.create(candidate);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
                throw new BadRequestException("Only http:// and https:// destination URLs are allowed.");
            }
            if (host == null || host.isBlank()) {
                throw new BadRequestException("Please provide a valid destination URL with a valid host.");
            }
            return candidate;
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Please provide a valid destination URL.");
        }
    }

    private String generateRandomShortCode() {
        StringBuilder code = new StringBuilder(6);
        do {
            code.setLength(0);
            for (int i = 0; i < 6; i++) {
                code.append(SHORT_CODE_CHARS.charAt(random.nextInt(SHORT_CODE_CHARS.length())));
            }
        } while (urlRepository.existsByShortUrl(code.toString()));
        return code.toString();
    }

    private String buildQrTargetUrl(Url url) {
        String code = (url.getCustomUrl() != null && !url.getCustomUrl().isBlank())
                ? url.getCustomUrl()
                : url.getShortUrl();
        return buildQrTargetUrl(code);
    }

    private String buildQrTargetUrl(String code) {
        return getBaseFrontendUrl() + "/" + code;
    }

    private String getBaseFrontendUrl() {
        String baseUrl = (frontendUrl != null && !frontendUrl.isBlank())
                ? frontendUrl.trim()
                : "https://trimrr-urlshortner.vercel.app";
        return baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
    }

    public UrlResponse mapToResponse(Url url) {
        boolean isExpired = (url.getExpiresAt() != null && url.getExpiresAt().isBefore(LocalDateTime.now(ZoneOffset.UTC)))
                || (url.getMaxClicks() != null && url.getClickCount() >= url.getMaxClicks());

        String qrCode = url.getQrCode();
        if (qrCode == null || qrCode.isBlank()) {
            try {
                qrCode = qrCodeService.generateQrCodeBase64(
                        buildQrTargetUrl(url), 300, 300,
                        url.getQrForegroundColor() != null ? url.getQrForegroundColor() : "#0F172A",
                        url.getQrBackgroundColor() != null ? url.getQrBackgroundColor() : "#FFFFFF"
                );
            } catch (Exception e) {
                log.warn("Failed to regenerate missing QR code for urlId={}: {}", url.getId(), e.getMessage());
            }
        }

        return UrlResponse.builder()
                .id(url.getId())
                .title(url.getTitle())
                .originalUrl(url.getOriginalUrl())
                .shortUrl(url.getShortUrl())
                .customUrl(url.getCustomUrl())
                .qrCode(qrCode)
                .qrForegroundColor(url.getQrForegroundColor())
                .qrBackgroundColor(url.getQrBackgroundColor())
                .expiresAt(url.getExpiresAt())
                .isActive(Boolean.TRUE.equals(url.getIsActive()) && !isExpired)
                .clickCount(url.getClickCount())
                .maxClicks(url.getMaxClicks())
                .hasPassword(url.getPassword() != null && !url.getPassword().isBlank())
                .isExpired(isExpired)
                .createdAt(url.getCreatedAt())
                .updatedAt(url.getUpdatedAt())
                .build();
    }
}
