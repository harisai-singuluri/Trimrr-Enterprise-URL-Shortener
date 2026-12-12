package com.urlshortener.repository;

import com.urlshortener.entity.Url;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
public interface UrlRepository extends JpaRepository<Url, Long> {
    Optional<Url> findByShortUrl(String shortUrl);
    Optional<Url> findByCustomUrl(String customUrl);

    @Query("SELECT u FROM Url u WHERE u.shortUrl = :code OR u.customUrl = :code")
    Optional<Url> findByShortUrlOrCustomUrl(@Param("code") String code);

    List<Url> findAllByUserIdOrderByCreatedAtDesc(Long userId);

    boolean existsByShortUrl(String shortUrl);
    boolean existsByCustomUrl(String customUrl);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("UPDATE Url u SET u.clickCount = u.clickCount + 1, " +
           "u.isActive = CASE WHEN u.maxClicks IS NOT NULL AND (u.clickCount + 1) >= u.maxClicks THEN false ELSE u.isActive END " +
           "WHERE u.id = :id AND u.isActive = true")
    int incrementClickCountAtomic(@Param("id") Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("UPDATE Url u SET u.clickCount = u.clickCount + 1, " +
           "u.isActive = CASE WHEN u.maxClicks IS NOT NULL AND (u.clickCount + 1) >= u.maxClicks THEN false ELSE u.isActive END " +
           "WHERE u.id = :id AND u.isActive = true AND (u.maxClicks IS NULL OR u.clickCount < u.maxClicks)")
    int claimBurnerClickAtomic(@Param("id") Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("UPDATE Url u SET u.isActive = false WHERE u.id = :id AND u.isActive = true")
    int deactivateUrl(@Param("id") Long id);
}
