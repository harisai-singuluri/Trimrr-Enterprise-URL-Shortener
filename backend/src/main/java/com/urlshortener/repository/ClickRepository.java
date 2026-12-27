package com.urlshortener.repository;

import com.urlshortener.entity.Click;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface ClickRepository extends JpaRepository<Click, Long> {
    List<Click> findAllByUrlIdOrderByCreatedAtDesc(Long urlId);
    List<Click> findAllByUrlIdIn(List<Long> urlIds);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("DELETE FROM Click c WHERE c.url.id = :urlId")
    void deleteAllByUrlId(@Param("urlId") Long urlId);
}
