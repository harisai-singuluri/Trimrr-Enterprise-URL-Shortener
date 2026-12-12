package com.urlshortener.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UnlockRequest {
    @NotBlank(message = "Password is required")
    @Size(max = 200, message = "Password must not exceed 200 characters")
    private String password;
}
