package com.urlshortener.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.Map;

@RestController
@Tag(name = "Health", description = "Service liveness and database readiness checks")
public class HealthController {

    private static final Logger log = LoggerFactory.getLogger(HealthController.class);
    private static final String SERVICE_NAME = "URL Shortener API";

    private final DataSource dataSource;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping({"/", "/health", "/api/health"})
    @Operation(summary = "Liveness check")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", SERVICE_NAME,
                "timestamp", System.currentTimeMillis()
        ));
    }

    @GetMapping("/api/health/ready")
    @Operation(summary = "Database readiness check")
    public ResponseEntity<Map<String, Object>> readinessCheck() {
        boolean dbUp = false;
        try (Connection connection = dataSource.getConnection()) {
            dbUp = connection.isValid(2);
        } catch (Exception ex) {
            log.warn("Database readiness probe failed: {}", ex.getMessage());
        }

        if (dbUp) {
            return ResponseEntity.ok(Map.of(
                    "status", "UP",
                    "service", SERVICE_NAME,
                    "database", "UP",
                    "timestamp", System.currentTimeMillis()
            ));
        }

        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "status", "DOWN",
                "service", SERVICE_NAME,
                "database", "DOWN",
                "timestamp", System.currentTimeMillis()
        ));
    }
}
