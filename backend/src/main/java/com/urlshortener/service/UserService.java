package com.urlshortener.service;

import com.urlshortener.dto.UserRegisterRequest;
import com.urlshortener.dto.UserResponse;
import com.urlshortener.entity.User;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ResourceNotFoundException;
import com.urlshortener.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class UserService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".png", ".jpg", ".jpeg", ".webp", ".gif");
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"
    );

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.upload.dir}")
    private String uploadDir;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public UserResponse register(UserRegisterRequest request, MultipartFile profilePicFile) {
        if (request == null) {
            throw new BadRequestException("Registration payload is required.");
        }
        String rawName = request.getName() != null ? request.getName().trim() : "";
        if (rawName.length() < 2 || rawName.length() > 50) {
            throw new BadRequestException("Name must be between 2 and 50 characters.");
        }

        String normalizedEmail = request.getEmail() != null
                ? request.getEmail().trim().toLowerCase(Locale.ROOT)
                : "";
        if (normalizedEmail.length() > 255 || !EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
            throw new BadRequestException("Please provide a valid email address.");
        }

        String rawPassword = request.getPassword();
        if (rawPassword == null || rawPassword.length() < 6 || rawPassword.length() > 200) {
            throw new BadRequestException("Password must be between 6 and 200 characters.");
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new BadRequestException("Email is already registered!");
        }

        String profilePicUrl;
        if (profilePicFile != null && !profilePicFile.isEmpty()) {
            profilePicUrl = saveProfilePicture(profilePicFile);
        } else {
            profilePicUrl = "https://api.dicebear.com/7.x/initials/svg?seed="
                    + URLEncoder.encode(normalizedName, StandardCharsets.UTF_8);
        }

        User user = User.builder()
                .email(normalizedEmail)
                .password(passwordEncoder.encode(request.getPassword()))
                .name(normalizedName)
                .profilePic(profilePicUrl)
                .build();

        User savedUser = userRepository.save(user);
        return mapToResponse(savedUser);
    }

    public UserResponse getUserDetails(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return mapToResponse(user);
    }

    private String saveProfilePicture(MultipartFile file) {
        String rawFilename = file.getOriginalFilename();
        if (rawFilename == null || rawFilename.isBlank() || rawFilename.contains("..")) {
            throw new BadRequestException("Invalid profile picture filename.");
        }

        String safeName = Paths.get(rawFilename).getFileName().toString();
        int dotIndex = safeName.lastIndexOf('.');
        if (dotIndex < 0) {
            throw new BadRequestException("Profile picture must have an allowed image extension (.png, .jpg, .jpeg, .webp, .gif).");
        }
        String extension = safeName.substring(dotIndex).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new BadRequestException("Unsupported image format. Allowed: .png, .jpg, .jpeg, .webp, .gif");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new BadRequestException("Invalid image content type.");
        }

        try {
            Path uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(uploadRoot);

            String fileName = "dp-" + UUID.randomUUID() + extension;
            Path targetPath = uploadRoot.resolve(fileName).normalize();
            if (!targetPath.startsWith(uploadRoot)) {
                throw new BadRequestException("Invalid upload path.");
            }

            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            return "/uploads/" + fileName;
        } catch (IOException ex) {
            throw new RuntimeException("Could not store file. Please try again!", ex);
        }
    }

    public UserResponse mapToResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .profilePic(user.getProfilePic())
                .role("authenticated")
                .createdAt(user.getCreatedAt())
                .build();
    }
}
