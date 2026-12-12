package com.urlshortener.unit;

import com.urlshortener.dto.ClickResponse;
import com.urlshortener.entity.Click;
import com.urlshortener.entity.Url;
import com.urlshortener.entity.User;
import com.urlshortener.exception.BadRequestException;
import com.urlshortener.exception.ForbiddenException;
import com.urlshortener.exception.ResourceNotFoundException;
import com.urlshortener.repository.ClickRepository;
import com.urlshortener.repository.UrlRepository;
import com.urlshortener.service.ClickService;
import com.urlshortener.service.UrlCacheService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ClickServiceUnitTest {

    @Mock
    private ClickRepository clickRepository;

    @Mock
    private UrlRepository urlRepository;

    @Mock
    private UrlCacheService urlCacheService;

    @InjectMocks
    private ClickService clickService;

    private User owner;
    private User otherUser;

    @BeforeEach
    void setUp() {
        owner = User.builder().id(1L).email("owner@trimrr.test").name("Owner").build();
        otherUser = User.builder().id(2L).email("other@trimrr.test").name("Other").build();
    }

    @Test
    @DisplayName("recordClick rejects inactive, expired, and exhausted burner links and evicts cache")
    void recordClickRejectsInvalidLinksAndEvictsCache() {
        Url inactive = Url.builder().id(10L).shortUrl("in10").customUrl("in-ten").isActive(false).build();
        when(urlRepository.findById(10L)).thenReturn(Optional.of(inactive));
        assertThrows(BadRequestException.class, () ->
                clickService.recordClick(10L, "NYC", "US", "desktop", "Chrome", "macOS", "Direct"));
        verify(urlCacheService).evict("in10", "in-ten");

        Url expired = Url.builder()
                .id(11L)
                .shortUrl("ex11")
                .isActive(true)
                .expiresAt(LocalDateTime.now(ZoneOffset.UTC).minusMinutes(1))
                .build();
        when(urlRepository.findById(11L)).thenReturn(Optional.of(expired));
        assertThrows(BadRequestException.class, () ->
                clickService.recordClick(11L, "NYC", "US", "desktop", "Chrome", "macOS", "Direct"));
        verify(urlCacheService).evict("ex11", null);
        verify(urlRepository).deactivateUrl(11L);

        Url exhaustedBurner = Url.builder()
                .id(12L)
                .shortUrl("bu12")
                .customUrl("burn-12")
                .isActive(true)
                .maxClicks(3)
                .build();
        when(urlRepository.findById(12L)).thenReturn(Optional.of(exhaustedBurner));
        when(urlRepository.claimBurnerClickAtomic(12L)).thenReturn(0);

        assertThrows(BadRequestException.class, () ->
                clickService.recordClick(12L, "NYC", "US", "desktop", "Chrome", "macOS", "Direct"));
        verify(urlCacheService).evict("bu12", "burn-12");
        verify(clickRepository, never()).save(any());
    }

    @Test
    @DisplayName("recordClick increments atomically and saves Click row with fallback defaults")
    void recordClickIncrementsAndSavesClickRow() {
        Url burner = Url.builder()
                .id(20L)
                .shortUrl("ok20")
                .customUrl("ok-twenty")
                .isActive(true)
                .maxClicks(5)
                .build();

        when(urlRepository.findById(20L)).thenReturn(Optional.of(burner));
        when(urlRepository.claimBurnerClickAtomic(20L)).thenReturn(1);
        when(urlRepository.getReferenceById(20L)).thenReturn(burner);

        clickService.recordClick(20L, "  ", null, "", "Firefox", null, "  ");

        verify(urlCacheService).evict("ok20", "ok-twenty");
        ArgumentCaptor<Click> clickCaptor = ArgumentCaptor.forClass(Click.class);
        verify(clickRepository).save(clickCaptor.capture());

        Click saved = clickCaptor.getValue();
        assertEquals("Unknown", saved.getCity());
        assertEquals("Unknown", saved.getCountry());
        assertEquals("desktop", saved.getDevice());
        assertEquals("Firefox", saved.getBrowser());
        assertEquals("Unknown", saved.getOs());
        assertEquals("Direct", saved.getReferrer());
    }

    @Test
    @DisplayName("recordClick throws ResourceNotFoundException when URL does not exist")
    void recordClickThrowsWhenUrlMissing() {
        when(urlRepository.findById(404L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () ->
                clickService.recordClick(404L, "City", "Country", "mobile", "Safari", "iOS", "https://ref.example"));
    }

    @Test
    @DisplayName("getClicksForUrl enforces ownership and maps results for owner")
    void getClicksForUrlEnforcesOwnership() {
        Url owned = Url.builder().id(30L).user(owner).build();
        when(urlRepository.findById(30L)).thenReturn(Optional.of(owned));

        assertThrows(ForbiddenException.class, () -> clickService.getClicksForUrl(30L, otherUser.getId()));

        Click click = Click.builder()
                .id(1L)
                .url(owned)
                .city("London")
                .country("UK")
                .device("mobile")
                .browser("Safari")
                .os("iOS")
                .referrer("Direct")
                .build();
        when(clickRepository.findAllByUrlIdOrderByCreatedAtDesc(30L)).thenReturn(List.of(click));

        List<ClickResponse> responses = clickService.getClicksForUrl(30L, owner.getId());
        assertEquals(1, responses.size());
        assertEquals(30L, responses.get(0).getUrlId());
        assertEquals("London", responses.get(0).getCity());
    }

}
