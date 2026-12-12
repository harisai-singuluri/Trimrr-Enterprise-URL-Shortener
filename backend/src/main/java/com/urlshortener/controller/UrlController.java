package com.urlshortener.controller;

import com.urlshortener.dto.UnlockRequest;
import com.urlshortener.dto.UnlockResponse;
import com.urlshortener.dto.UrlRequest;
import com.urlshortener.dto.UrlResponse;
import com.urlshortener.dto.UrlUpdateRequest;
import com.urlshortener.entity.Url;
import com.urlshortener.security.CustomUserDetails;
import com.urlshortener.service.QrCodeService;
import com.urlshortener.service.UrlService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/urls")
@Tag(name = "URLs", description = "Short link management, resolution, password unlock, and QR preview")
public class UrlController {

    private final UrlService urlService;
    private final QrCodeService qrCodeService;

    public UrlController(UrlService urlService, QrCodeService qrCodeService) {
        this.urlService = urlService;
        this.qrCodeService = qrCodeService;
    }

    @PostMapping
    @Operation(summary = "Create a new shortened URL")
    public ResponseEntity<UrlResponse> createUrl(
            @Valid @RequestBody UrlRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        UrlResponse response = urlService.createUrl(request, requireUser(userDetails).getUser());
        return ResponseEntity.ok(response);
    }

    @GetMapping
    @Operation(summary = "List all shortened URLs owned by the authenticated user")
    public ResponseEntity<List<UrlResponse>> getUserUrls(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        List<UrlResponse> responses = urlService.getUserUrls(requireUser(userDetails).getId());
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get details for a specific shortened URL")
    public ResponseEntity<UrlResponse> getUrlDetails(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        UrlResponse response = urlService.getUrlDetails(id, requireUser(userDetails).getId());
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing shortened URL")
    public ResponseEntity<UrlResponse> updateUrl(
            @PathVariable("id") Long id,
            @Valid @RequestBody UrlUpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        UrlResponse response = urlService.updateUrl(id, request, requireUser(userDetails).getId());
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a shortened URL")
    public ResponseEntity<Void> deleteUrl(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        urlService.deleteUrl(id, requireUser(userDetails).getId());
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Activate or deactivate a shortened URL")
    public ResponseEntity<UrlResponse> toggleUrlStatus(
            @PathVariable("id") Long id,
            @RequestParam("isActive") Boolean isActive,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        UrlResponse response = urlService.toggleUrlStatus(id, isActive, requireUser(userDetails).getId());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/resolve/{code}")
    @Operation(summary = "Resolve public metadata for a short URL code")
    public ResponseEntity<UrlResponse> resolveUrl(@PathVariable("code") String code) {
        Url url = urlService.resolveUrl(code);
        UrlResponse response = urlService.mapToResponse(url);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    @PostMapping("/unlock/{code}")
    @Operation(summary = "Verify password and unlock a protected short URL")
    public ResponseEntity<UnlockResponse> unlockUrl(
            @PathVariable("code") String code,
            @Valid @RequestBody UnlockRequest request) {
        Url url = urlService.verifyPasswordAndResolve(code, request.getPassword());
        return ResponseEntity.ok(UnlockResponse.builder()
                .originalUrl(url.getOriginalUrl())
                .title(url.getTitle())
                .success(true)
                .build());
    }

    @GetMapping("/preview-qr")
    @Operation(summary = "Generate a live custom QR code PNG preview")
    public ResponseEntity<Map<String, String>> previewQr(
            @RequestParam("text") String text,
            @RequestParam(value = "fgColor", defaultValue = "#0F172A") String fgColor,
            @RequestParam(value = "bgColor", defaultValue = "#FFFFFF") String bgColor,
            @RequestParam(value = "size", defaultValue = "350") int size,
            @RequestParam(value = "ecc", defaultValue = "M") String ecc) {
        String qr = qrCodeService.generateQrCodeBase64(text, size, size, fgColor, bgColor, ecc);
        return ResponseEntity.ok(Map.of("qrCode", qr));
    }

    private CustomUserDetails requireUser(CustomUserDetails userDetails) {
        if (userDetails == null) {
            throw new InsufficientAuthenticationException("Authentication is required");
        }
        return userDetails;
    }
}
