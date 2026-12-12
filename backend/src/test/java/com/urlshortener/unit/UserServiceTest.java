package com.urlshortener.unit;

import com.urlshortener.dto.UserRegisterRequest;
import com.urlshortener.dto.UserResponse;
import com.urlshortener.entity.User;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ResourceNotFoundException;
import com.urlshortener.repository.UserRepository;
import com.urlshortener.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(userService, "uploadDir", tempDir.toString());
    }

    @Test
    @DisplayName("Normalizes email and name on register and falls back to Dicebear avatar")
    void registersWithNormalizedEmailAndDefaultAvatar() {
        UserRegisterRequest request = UserRegisterRequest.builder()
                .email("  Alice.Smith@Example.COM  ")
                .name("  Alice Smith  ")
                .password("plainPass123")
                .build();

        when(userRepository.existsByEmail("alice.smith@example.com")).thenReturn(false);
        when(passwordEncoder.encode("plainPass123")).thenReturn("$2a$encoded");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            u.setId(10L);
            return u;
        });

        UserResponse response = userService.register(request, null);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());

        User persisted = userCaptor.getValue();
        assertEquals("alice.smith@example.com", persisted.getEmail());
        assertEquals("Alice Smith", persisted.getName());
        assertEquals("$2a$encoded", persisted.getPassword());
        assertEquals("https://api.dicebear.com/7.x/initials/svg?seed=Alice+Smith", persisted.getProfilePic());

        assertEquals(10L, response.getId());
        assertEquals("alice.smith@example.com", response.getEmail());
        assertEquals("authenticated", response.getRole());
    }

    @Test
    @DisplayName("Rejects duplicate normalized email with BadRequestException")
    void rejectsDuplicateNormalizedEmail() {
        UserRegisterRequest request = UserRegisterRequest.builder()
                .email("  EXISTING@Trimrr.IO ")
                .name("Existing")
                .password("secret123")
                .build();

        when(userRepository.existsByEmail("existing@trimrr.io")).thenReturn(true);

        assertThrows(BadRequestException.class, () -> userService.register(request, null));
        verify(userRepository, never()).save(any());
    }

    @ParameterizedTest
    @CsvSource({
            "avatar.png, image/png, .png",
            "photo.JPG, image/jpeg, .jpg",
            "photo.jpeg, image/jpg, .jpeg",
            "icon.webp, image/webp, .webp",
            "anim.gif, image/gif, .gif"
    })
    @DisplayName("Allows whitelisted image extensions and stores file safely inside uploadDir")
    void allowsWhitelistedImageExtensions(String filename, String contentType, String expectedExt) throws IOException {
        UserRegisterRequest request = UserRegisterRequest.builder()
                .email("user@trimrr.io")
                .name("Tester")
                .password("secret123")
                .build();

        byte[] payload = "fake-image-bytes".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile file = new MockMultipartFile("profilePic", filename, contentType, payload);

        when(userRepository.existsByEmail("user@trimrr.io")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });

        UserResponse response = userService.register(request, file);

        assertNotNull(response.getProfilePic());
        assertTrue(response.getProfilePic().startsWith("/uploads/dp-"));
        assertTrue(response.getProfilePic().endsWith(expectedExt));

        String storedFilename = response.getProfilePic().substring("/uploads/".length());
        Path storedPath = tempDir.resolve(storedFilename);
        assertTrue(Files.exists(storedPath));
        assertArrayEquals(payload, Files.readAllBytes(storedPath));
    }

    @ParameterizedTest
    @CsvSource({
            "vector.svg, image/svg+xml",
            "xss.html, text/html",
            "script.js, application/javascript",
            "noextension, image/png",
            "../escape.png, image/png",
            "sub/../../escape.png, image/png"
    })
    @DisplayName("Rejects disallowed extensions (.svg, .html, etc.) and path traversal filenames")
    void rejectsDisallowedExtensionsAndPathTraversal(String filename, String contentType) {
        UserRegisterRequest request = UserRegisterRequest.builder()
                .email("attacker@trimrr.io")
                .name("Attacker")
                .password("secret123")
                .build();

        MockMultipartFile file = new MockMultipartFile("profilePic", filename, contentType, "payload".getBytes(StandardCharsets.UTF_8));
        when(userRepository.existsByEmail("attacker@trimrr.io")).thenReturn(false);

        assertThrows(BadRequestException.class, () -> userService.register(request, file));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Rejects allowed extension when content-type is invalid or missing")
    void rejectsInvalidContentTypeWithAllowedExtension() {
        UserRegisterRequest request = UserRegisterRequest.builder()
                .email("badmime@trimrr.io")
                .name("Mime")
                .password("secret123")
                .build();

        MockMultipartFile htmlDisguised = new MockMultipartFile(
                "profilePic", "avatar.png", "text/html", "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8)
        );
        when(userRepository.existsByEmail("badmime@trimrr.io")).thenReturn(false);

        assertThrows(BadRequestException.class, () -> userService.register(request, htmlDisguised));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("getUserDetails returns user response or throws ResourceNotFoundException")
    void getUserDetailsFoundAndNotFound() {
        User user = User.builder()
                .id(5L)
                .email("me@trimrr.io")
                .name("Me")
                .profilePic("/uploads/dp-1.png")
                .build();

        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        UserResponse found = userService.getUserDetails(5L);
        assertEquals("me@trimrr.io", found.getEmail());
        assertEquals("/uploads/dp-1.png", found.getProfilePic());

        assertThrows(ResourceNotFoundException.class, () -> userService.getUserDetails(999L));
    }
}
