package com.urlshortener.controller;

import com.urlshortener.entity.Url;
import com.urlshortener.service.ClickService;
import com.urlshortener.service.UrlService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.io.IOException;

@Controller
public class RedirectController {

    private final UrlService urlService;
    private final ClickService clickService;
    private final String frontendUrl;

    public RedirectController(UrlService urlService, 
                              ClickService clickService,
                              @org.springframework.beans.factory.annotation.Value("${app.frontend-url:https://trimrr-urlshortner.vercel.app}") String frontendUrl) {
        this.urlService = urlService;
        this.clickService = clickService;
        this.frontendUrl = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
    }

    @GetMapping("/r/{code}")
    public void handleRedirect(
            @PathVariable("code") String code,
            HttpServletRequest request,
            HttpServletResponse response) throws IOException {

        Url url;
        try {
            url = urlService.resolveUrl(code);
        } catch (Exception e) {
            // Redirect to frontend error/expired notice
            response.sendRedirect(frontendUrl + "/?error=" + java.net.URLEncoder.encode(e.getMessage(), "UTF-8"));
            return;
        }

        // If link is password protected, divert visitor to password unlock page
        if (url.getPassword() != null && !url.getPassword().isBlank()) {
            response.sendRedirect(frontendUrl + "/unlock/" + code);
            return;
        }

        // Increment click count (and handle auto-destruct limit)
        urlService.incrementClick(url);

        String userAgent = request.getHeader("User-Agent");
        String referrer = request.getHeader("Referer");
        String ipAddress = getClientIp(request);

