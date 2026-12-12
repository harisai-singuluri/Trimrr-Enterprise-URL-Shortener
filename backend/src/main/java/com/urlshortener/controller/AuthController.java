package com.urlshortener.controller;

import com.urlshortener.dto.AuthResponse;
import com.urlshortener.dto.UserLoginRequest;
import com.urlshortener.dto.UserRegisterRequest;
import com.urlshortener.dto.UserResponse;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.security.CustomUserDetails;
import com.urlshortener.security.JwtTokenProvider;
import com.urlshortener.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Valid;
import jakarta.validation.Validator;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "User registration, login, and profile endpoints")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserService userService;
    private final JwtTokenProvider tokenProvider;
    private final Validator validator;

    public AuthController(AuthenticationManager authenticationManager,
                          UserService userService,
                          JwtTokenProvider tokenProvider,
                          Validator validator) {
        this.authenticationManager = authenticationManager;
        this.userService = userService;
        this.tokenProvider = tokenProvider;
        this.validator = validator;
    }

    @PostMapping(value = "/register", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Register a new user with optional profile picture")
    public ResponseEntity<UserResponse> registerUser(
            @RequestParam("name") String name,
            @RequestParam("email") String email,
            @RequestParam("password") String password,
            @RequestParam(value = "profilePic", required = false) MultipartFile profilePic) {

        UserRegisterRequest request = UserRegisterRequest.builder()
                .name(name != null ? name.trim() : "")
                .email(email != null ? email.trim().toLowerCase(Locale.ROOT) : "")
                .password(password)
                .build();

        Set<ConstraintViolation<UserRegisterRequest>> violations = validator.validate(request);
        if (!violations.isEmpty()) {
            String message = violations.stream()
                    .map(ConstraintViolation::getMessage)
                    .collect(Collectors.joining("; "));
            throw new BadRequestException(message);
        }

        UserResponse userResponse = userService.register(request, profilePic);
        return ResponseEntity.ok(userResponse);
    }

    @PostMapping(value = "/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Register a new user with JSON payload")
    public ResponseEntity<UserResponse> registerUserJson(@Valid @RequestBody UserRegisterRequest request) {
        request.setEmail(request.getEmail().trim().toLowerCase(Locale.ROOT));
        request.setName(request.getName().trim());
        UserResponse userResponse = userService.register(request, null);
        return ResponseEntity.ok(userResponse);
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate user and issue JWT token")
    public ResponseEntity<AuthResponse> authenticateUser(@Valid @RequestBody UserLoginRequest loginRequest) {
        String normalizedEmail = loginRequest.getEmail().trim().toLowerCase(Locale.ROOT);
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        normalizedEmail,
                        loginRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        UserResponse userResponse = userService.mapToResponse(userDetails.getUser());

        return ResponseEntity.ok(new AuthResponse(jwt, userResponse));
    }

    @GetMapping("/me")
    @Operation(summary = "Get the currently authenticated user")
    public ResponseEntity<UserResponse> getCurrentUser(@AuthenticationPrincipal CustomUserDetails userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UserResponse userResponse = userService.mapToResponse(userDetails.getUser());
        return ResponseEntity.ok(userResponse);
    }
}
