package com.urlshortener.service;

import com.urlshortener.dto.ClickResponse;
import com.urlshortener.entity.Click;
import com.urlshortener.entity.Url;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ResourceNotFoundException;
import com.urlshortener.repository.ClickRepository;
import com.urlshortener.repository.UrlRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Service
public class ClickService {

    private static final Logger log = LoggerFactory.getLogger(ClickService.class);

    private final ClickRepository clickRepository;
    private final UrlRepository urlRepository;

    public ClickService(ClickRepository clickRepository, UrlRepository urlRepository) {
        this.clickRepository = clickRepository;
        this.urlRepository = urlRepository;
    }

    @Transactional
    public void recordClick(Long urlId, String city, String country, String device, String browser, String os, String referrer) {
        saveClickInternal(urlId, city, country, device, browser, os, referrer);
    }

    @Async
    @Transactional
    public CompletableFuture<Void> recordClickAsync(Long urlId, String city, String country, String device, String browser, String os, String referrer) {
        try {
            saveClickInternal(urlId, city, country, device, browser, os, referrer);
        } catch (Exception e) {
            log.error("Failed to asynchronously record click for urlId={}: {}", urlId, e.getMessage());
        }
        return CompletableFuture.completedFuture(null);
    }

    private void saveClickInternal(Long urlId, String city, String country, String device, String browser, String os, String referrer) {
        Url url = urlRepository.findById(urlId)
                .orElseThrow(() -> new ResourceNotFoundException("URL not found with id: " + urlId));

        int newCount = (url.getClickCount() == null ? 0 : url.getClickCount()) + 1;
        url.setClickCount(newCount);
        if (url.getMaxClicks() != null && newCount >= url.getMaxClicks()) {
            url.setIsActive(false);
        }
        urlRepository.save(url);

