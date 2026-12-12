package com.urlshortener.controller;

import com.urlshortener.entity.Url;
import com.urlshortener.service.ClickService;
import com.urlshortener.service.UrlService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Controller
public class RedirectController {

    private final UrlService urlService;
    private final ClickService clickService;
    private final String frontendUrl;

    public RedirectController(UrlService urlService,
                              ClickService clickService,
                              @Value("${app.frontend-url:https://trimrr-urlshortner.vercel.app}") String frontendUrl) {
        this.urlService = urlService;
        this.clickService = clickService;
        String trimmed = (frontendUrl != null && !frontendUrl.isBlank()) ? frontendUrl.trim() : "https://trimrr-urlshortner.vercel.app";
        this.frontendUrl = trimmed.endsWith("/") ? trimmed.substring(0, trimmed.length() - 1) : trimmed;
    }

    @GetMapping("/r/{code}")
    public void handleRedirect(
            @PathVariable("code") String code,
            HttpServletRequest request,
            HttpServletResponse response) throws IOException {

        response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
        response.setHeader("Pragma", "no-cache");

        Url url;
        try {
            url = urlService.resolveUrl(code);
        } catch (Exception e) {
            redirectToFrontendError(response, e.getMessage());
            return;
        }

        if (url.getPassword() != null && !url.getPassword().isBlank()) {
            response.sendRedirect(frontendUrl + "/unlock/" + URLEncoder.encode(code, StandardCharsets.UTF_8));
            return;
        }

        String destination = url.getOriginalUrl();
        String lowerDest = destination != null ? destination.trim().toLowerCase(Locale.ROOT) : "";
        if (!lowerDest.startsWith("http://") && !lowerDest.startsWith("https://")) {
            redirectToFrontendError(response, "Unsafe destination URL blocked.");
            return;
        }

        // Synchronously claim the click atomically so concurrent burner links cannot be over-used
        try {
            urlService.incrementClick(url);
        } catch (Exception e) {
            redirectToFrontendError(response, e.getMessage());
            return;
        }

        String userAgent = request.getHeader("User-Agent");
        String referrer = request.getHeader("Referer");
        String os = parseOs(userAgent);
        String browser = parseBrowser(userAgent);
        String device = parseDevice(userAgent);

        // Insert only the analytics row asynchronously; clickCount was already incremented above
        clickService.insertClickAnalyticsAsync(url.getId(), "Localhost", "Localhost", device, browser, os, referrer);

        response.sendRedirect(destination);
    }

    private void redirectToFrontendError(HttpServletResponse response, String message) throws IOException {
        String safeMessage = (message != null && !message.isBlank()) ? message : "Link unavailable";
        response.sendRedirect(frontendUrl + "/?error=" + URLEncoder.encode(safeMessage, StandardCharsets.UTF_8));
    }

    private String parseOs(String ua) {
        if (ua == null) return "Unknown";
        String lower = ua.toLowerCase(Locale.ROOT);
        if (lower.contains("windows")) return "Windows";
        if (lower.contains("iphone") || lower.contains("ipad") || lower.contains("ipod")) return "iOS";
        if (lower.contains("android")) return "Android";
        if (lower.contains("macintosh") || lower.contains("mac os")) return "macOS";
        if (lower.contains("linux")) return "Linux";
        return "Unknown";
    }

    private String parseBrowser(String ua) {
        if (ua == null) return "Unknown";
        String lower = ua.toLowerCase(Locale.ROOT);
        if (lower.contains("chrome") && !lower.contains("chromium") && !lower.contains("edg") && !lower.contains("opr")) return "Chrome";
        if (lower.contains("safari") && !lower.contains("chrome") && !lower.contains("android")) return "Safari";
        if (lower.contains("firefox")) return "Firefox";
        if (lower.contains("edge") || lower.contains("edg")) return "Edge";
        if (lower.contains("opera") || lower.contains("opr")) return "Opera";
        return "Unknown";
    }

    private String parseDevice(String ua) {
        if (ua == null) return "desktop";
        String lower = ua.toLowerCase(Locale.ROOT);
        if (lower.contains("tablet") || lower.contains("ipad")) return "tablet";
        if (lower.contains("mobile") || lower.contains("android") || lower.contains("iphone")) return "mobile";
        return "desktop";
    }
}
