package com.urlshortener.controller;

import com.urlshortener.dto.UnlockRequest;
import com.urlshortener.dto.UnlockResponse;
import com.urlshortener.dto.UrlRequest;
import com.urlshortener.dto.UrlResponse;
import com.urlshortener.entity.Url;
import com.urlshortener.security.CustomUserDetails;
import com.urlshortener.service.UrlService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/urls")
public class UrlController {

    private final UrlService urlService;
    private final com.urlshortener.service.QrCodeService qrCodeService;

    public UrlController(UrlService urlService, com.urlshortener.service.QrCodeService qrCodeService) {
        this.urlService = urlService;
        this.qrCodeService = qrCodeService;
    }

    @PostMapping
    public ResponseEntity<UrlResponse> createUrl(
            @Valid @RequestBody UrlRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        UrlResponse response = urlService.createUrl(request, userDetails.getUser());
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<List<UrlResponse>> getUserUrls(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        List<UrlResponse> responses = urlService.getUserUrls(userDetails.getId());
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<UrlResponse> getUrlDetails(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        UrlResponse response = urlService.getUrlDetails(id, userDetails.getId());
        return ResponseEntity.ok(response);
    }

