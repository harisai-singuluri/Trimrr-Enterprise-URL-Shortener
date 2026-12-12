package com.urlshortener.service;

import com.urlshortener.dto.ClickResponse;
import com.urlshortener.entity.Click;
import com.urlshortener.entity.Url;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ForbiddenException;
import com.urlshortener.exception.ResourceNotFoundException;
import com.urlshortener.repository.ClickRepository;
import com.urlshortener.repository.UrlRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Service
public class ClickService {

    private static final Logger log = LoggerFactory.getLogger(ClickService.class);

    private final ClickRepository clickRepository;
    private final UrlRepository urlRepository;
    private final UrlCacheService urlCacheService;

    public ClickService(ClickRepository clickRepository,
                        UrlRepository urlRepository,
                        UrlCacheService urlCacheService) {
        this.clickRepository = clickRepository;
        this.urlRepository = urlRepository;
        this.urlCacheService = urlCacheService;
    }

    @Transactional
    public void recordClick(Long urlId, String city, String country, String device, String browser, String os, String referrer) {
        Url url = urlRepository.findById(urlId)
                .orElseThrow(() -> new ResourceNotFoundException("URL not found with id: " + urlId));

        if (!Boolean.TRUE.equals(url.getIsActive())) {
            urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
            throw new BadRequestException("This link has been deactivated or reached its usage limit.");
        }

        if (url.getExpiresAt() != null && url.getExpiresAt().isBefore(LocalDateTime.now(ZoneOffset.UTC))) {
            urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
            urlRepository.deactivateUrl(url.getId());
            throw new BadRequestException("This link has expired.");
        }

        int updated = url.getMaxClicks() != null
                ? urlRepository.claimBurnerClickAtomic(urlId)
                : urlRepository.incrementClickCountAtomic(urlId);

        if (updated == 0) {
            urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
            throw new BadRequestException("This burner link reached its maximum click limit and has self-destructed.");
        }

        if (url.getMaxClicks() != null) {
            urlCacheService.evict(url.getShortUrl(), url.getCustomUrl());
        }

        saveClickRow(urlId, city, country, device, browser, os, referrer);
    }

    /**
     * Inserts only the Click analytics row asynchronously when RedirectController
     * has already claimed the click count atomically.
     */
    @Async("clickAnalyticsExecutor")
    @Transactional
    public CompletableFuture<Void> insertClickAnalyticsAsync(
            Long urlId, String city, String country, String device, String browser, String os, String referrer) {
        try {
            saveClickRow(urlId, city, country, device, browser, os, referrer);
        } catch (Exception e) {
            log.error("Failed to asynchronously insert click analytics for urlId={}: {}", urlId, e.getMessage());
        }
        return CompletableFuture.completedFuture(null);
    }

    private void saveClickRow(Long urlId, String city, String country, String device, String browser, String os, String referrer) {
        Click click = Click.builder()
                .url(urlRepository.getReferenceById(urlId))
                .city(defaultIfBlank(city, "Unknown"))
                .country(defaultIfBlank(country, "Unknown"))
                .device(defaultIfBlank(device, "desktop"))
                .browser(defaultIfBlank(browser, "Unknown"))
                .os(defaultIfBlank(os, "Unknown"))
                .referrer(defaultIfBlank(referrer, "Direct"))
                .build();

        clickRepository.save(click);
    }

    private String defaultIfBlank(String value, String fallback) {
        return (value != null && !value.isBlank()) ? value : fallback;
    }

    @Transactional(readOnly = true)
    public List<ClickResponse> getClicksForUrl(Long urlId, Long userId) {
        Url url = urlRepository.findById(urlId)
                .orElseThrow(() -> new ResourceNotFoundException("URL not found"));
        if (!url.getUser().getId().equals(userId)) {
            throw new ForbiddenException("Unauthorized access to statistics");
        }

        return clickRepository.findAllByUrlIdOrderByCreatedAtDesc(urlId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ClickResponse> getClicksForUrls(List<Long> urlIds, Long userId) {
        if (urlIds == null || urlIds.isEmpty()) {
            return List.of();
        }

        List<Long> distinctIds = urlIds.stream()
                .filter(Objects::nonNull)
                .distinct()
                .collect(Collectors.toList());
        if (distinctIds.isEmpty()) {
            return List.of();
        }

        List<Url> urls = urlRepository.findAllById(distinctIds);
        for (Url url : urls) {
            if (!url.getUser().getId().equals(userId)) {
                throw new ForbiddenException("Unauthorized access to statistics");
            }
        }
        if (urls.size() != distinctIds.size()) {
            throw new ResourceNotFoundException("One or more requested URLs were not found");
        }

        return clickRepository.findAllByUrlIdIn(distinctIds)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private ClickResponse mapToResponse(Click click) {
        return ClickResponse.builder()
                .id(click.getId())
                .urlId(click.getUrl().getId())
                .city(click.getCity())
                .country(click.getCountry())
                .device(click.getDevice())
                .browser(click.getBrowser())
                .os(click.getOs())
                .referrer(click.getReferrer())
                .createdAt(click.getCreatedAt())
                .build();
    }
}
