package com.urlshortener.dto;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UrlRequest {

    @NotBlank(message = "Original URL is required")
    @Size(max = 2048, message = "Original URL must not exceed 2048 characters")
    private String originalUrl;

    @NotBlank(message = "Title is required")
    @Size(max = 255, message = "Title must not exceed 255 characters")
    private String title;

    @Size(max = 50, message = "Custom alias must not exceed 50 characters")
    private String customUrl;

    @JsonDeserialize(using = FlexibleLocalDateTimeDeserializer.class)
    private LocalDateTime expiresAt;

    @Size(max = 200, message = "Password must not exceed 200 characters")
    private String password;

    @Min(value = 1, message = "Click limit must be at least 1")
    @Max(value = 1_000_000, message = "Click limit must not exceed 1,000,000")
    private Integer maxClicks;

    @Size(max = 10, message = "QR foreground color must not exceed 10 characters")
    private String qrForegroundColor;

    @Size(max = 10, message = "QR background color must not exceed 10 characters")
    private String qrBackgroundColor;
}
