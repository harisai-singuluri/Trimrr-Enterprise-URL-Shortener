package com.urlshortener.controller;

import com.urlshortener.dto.ClickResponse;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.security.CustomUserDetails;
import com.urlshortener.service.ClickService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/clicks")
@Tag(name = "Clicks", description = "Click tracking and link analytics endpoints")
public class ClickController {

    private final ClickService clickService;

    public ClickController(ClickService clickService) {
        this.clickService = clickService;
    }

    @PostMapping
    @Operation(summary = "Record a click event for a shortened URL")
    public ResponseEntity<Void> recordClick(@RequestBody Map<String, Object> payload) {
        if (payload == null || payload.get("urlId") == null) {
            throw new BadRequestException("urlId is required");
        }
        Long urlId;
        try {
            urlId = Long.valueOf(payload.get("urlId").toString());
        } catch (NumberFormatException ex) {
            throw new BadRequestException("Invalid urlId");
        }

        String city = asString(payload.get("city"));
        String country = asString(payload.get("country"));
        String device = asString(payload.get("device"));
        String browser = asString(payload.get("browser"));
        String os = asString(payload.get("os"));
        String referrer = asString(payload.get("referrer"));

        clickService.recordClick(urlId, city, country, device, browser, os, referrer);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/url/{urlId}")
    @Operation(summary = "List click analytics for a single URL")
    public ResponseEntity<List<ClickResponse>> getClicksForUrl(
            @PathVariable("urlId") Long urlId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        List<ClickResponse> clicks = clickService.getClicksForUrl(urlId, requireUserId(userDetails));
        return ResponseEntity.ok(clicks);
    }

    @GetMapping("/urls")
    @Operation(summary = "List click analytics for multiple URLs")
    public ResponseEntity<List<ClickResponse>> getClicksForUrls(
            @RequestParam("ids") List<Long> urlIds,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        List<ClickResponse> clicks = clickService.getClicksForUrls(urlIds, requireUserId(userDetails));
        return ResponseEntity.ok(clicks);
    }

    private Long requireUserId(CustomUserDetails userDetails) {
        if (userDetails == null) {
            throw new InsufficientAuthenticationException("Authentication is required");
        }
        return userDetails.getId();
    }

    private String asString(Object value) {
        return value != null ? value.toString() : null;
    }
}
