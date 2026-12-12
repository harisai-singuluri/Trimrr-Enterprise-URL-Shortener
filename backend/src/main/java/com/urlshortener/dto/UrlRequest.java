package com.urlshortener.dto;

import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UrlRequest {

    @NotBlank(message = "Original URL is required")
    private String originalUrl;

    @NotBlank(message = "Title is required")
    private String title;

    private String customUrl;

    @JsonDeserialize(using = FlexibleLocalDateTimeDeserializer.class)
    private LocalDateTime expiresAt;

    private String password;

    private Integer maxClicks;

    private String qrForegroundColor;

    private String qrBackgroundColor;
}
