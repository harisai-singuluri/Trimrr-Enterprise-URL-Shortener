package com.urlshortener.dto;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UrlUpdateRequest {

    @Size(max = 255, message = "Title must not exceed 255 characters")
    private String title;

    @Size(max = 2048, message = "Original URL must not exceed 2048 characters")
    private String originalUrl;

    @JsonDeserialize(using = FlexibleLocalDateTimeDeserializer.class)
    private LocalDateTime expiresAt;

    private Boolean clearExpiresAt;

    @Min(value = 1, message = "Click limit must be at least 1")
    @Max(value = 1_000_000, message = "Click limit must not exceed 1,000,000")
    private Integer maxClicks;

    private Boolean clearMaxClicks;

    @Size(max = 10, message = "QR foreground color must not exceed 10 characters")
    private String qrForegroundColor;

    @Size(max = 10, message = "QR background color must not exceed 10 characters")
    private String qrBackgroundColor;
}
