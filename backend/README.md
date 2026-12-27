# Trimrr Backend (Java 21 + Spring Boot 3)

Standalone REST API powering the Trimrr URL Shortener platform. It owns authentication, short link management, atomic click enforcement, async analytics ingestion, rate limiting, and server-side branded QR code generation.

## Stack

- **Java 21 LTS** with Virtual Threads enabled (`spring.threads.virtual.enabled=true`)
- **Spring Boot 3.3.1** (Web, Data JPA, Security, Validation)
- **Stateless JWT Auth** (`jjwt` + `BCryptPasswordEncoder`)
- **Database**: H2 in PostgreSQL mode by default for zero-setup local runs; PostgreSQL 15+ in production via Docker / Render
- **QR Engine**: Google ZXing (`com.google.zxing:core` + `javase`) in headless PNG Base64 mode
- **API Documentation**: Springdoc OpenAPI / Swagger UI

## Architecture & Modules

```text
backend/src/main/java/com/urlshortener/
├── config/       # SecurityConfig, AsyncConfig, WebConfig, DataInitializer
├── controller/   # AuthController, UrlController, ClickController, RedirectController, HealthController
├── dto/          # Request/Response models + UTC LocalDateTime JSON codecs
├── entity/       # User, Url, Click JPA entities + database indexes
├── exception/    # GlobalExceptionHandler returning uniform JSON error payloads
├── repository/   # Spring Data JPA repositories & atomic click-claiming queries
├── security/     # JwtTokenProvider, JwtAuthenticationFilter, RateLimitingFilter
└── service/      # UrlService, UrlCacheService (positive + negative cache), ClickService, QrCodeService, UserService
```

## Database & Environment Variables

By default (`application.yml`), the API uses an in-memory H2 database configured in PostgreSQL compatibility mode. For production PostgreSQL deployment, configure:

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP port bound by Tomcat | `8080` |
| `SPRING_DATASOURCE_URL` | JDBC connection URL | `jdbc:h2:mem:urlshortener;...;MODE=PostgreSQL` |
| `SPRING_DATASOURCE_USERNAME` | Database username | `sa` |
| `SPRING_DATASOURCE_PASSWORD` | Database password | empty |
| `SPRING_DATASOURCE_DRIVER` | JDBC driver class | `org.h2.Driver` |
| `JWT_SECRET` | HMAC-SHA256 signing key (use a strong 256-bit secret in prod) | dev default |
| `JWT_EXPIRATION_MS` | Access token TTL in milliseconds | `86400000` (24h) |
| `FRONTEND_URL` | Public web origin used inside generated QR targets & redirect gates | `https://trimrr-urlshortner.vercel.app` |
| `CORS_ALLOWED_ORIGIN_PATTERNS` | Comma-separated allowed origin patterns | `http://localhost:*,http://127.0.0.1:*,https://*.vercel.app,https://*.onrender.com` |

## Running Locally & Testing

```bash
# Run Maven unit and integration tests (130 tests)
mvn clean test

# Start the API server on http://localhost:8080
mvn spring-boot:run
```

Swagger UI is available at `http://localhost:8080/swagger-ui/index.html`.
Health and readiness probes are exposed at `/api/health` and `/api/health/ready`.

### Core API Endpoints

- `POST /api/auth/register` (JSON or multipart form data with optional `profilePic`)
- `POST /api/auth/login` -> `{ token, user }`
- `GET /api/auth/me` (Bearer JWT required)
- `GET/POST /api/urls`, `GET/PUT/DELETE /api/urls/{id}`, `PUT /api/urls/{id}/status?isActive=true|false`
- `GET /api/urls/resolve/{code}` (`Cache-Control: no-store`)
- `POST /api/urls/unlock/{code}` (Passcode verification)
- `GET /api/urls/preview-qr` (Dynamic branded QR generator)
- `POST /api/clicks`, `GET /api/clicks/url/{urlId}`, `GET /api/clicks/urls?ids=...`
- `GET /r/{code}` (Direct HTTP `302` redirect with async analytics)
