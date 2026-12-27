# ⚡ Trimrr — Enterprise URL Shortener, Branded QR Studio & Real-Time Analytics

[![Live Demo](https://img.shields.io/badge/Live%20Frontend-trimrr--urlshortner.vercel.app-blue?style=for-the-badge&logo=vercel&logoColor=white)](https://trimrr-urlshortner.vercel.app/)
[![Backend API](https://img.shields.io/badge/Live%20Backend-url--shortner--1--2xvr.onrender.com-green?style=for-the-badge&logo=render&logoColor=white)](https://url-shortner-1-2xvr.onrender.com)
[![Java 21](https://img.shields.io/badge/Java-21%20LTS-orange?style=for-the-badge&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot 3](https://img.shields.io/badge/Spring%20Boot-3.3.1-brightgreen?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/)
[![Next.js 14](https://img.shields.io/badge/Next.js-14%20App%20Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

---

## 🌍 Live Project Links & Demo Account

- 🚀 **Live Website (Frontend)**: [https://trimrr-urlshortner.vercel.app/](https://trimrr-urlshortner.vercel.app/)
- ⚙️ **Live Backend API**: [https://url-shortner-1-2xvr.onrender.com](https://url-shortner-1-2xvr.onrender.com)
- 📖 **Interactive Swagger API Docs**: [https://url-shortner-1-2xvr.onrender.com/swagger-ui/index.html](https://url-shortner-1-2xvr.onrender.com/swagger-ui/index.html)
- ⚡ **Demo Login Credentials (Quick-fill button on `/auth`)**:
  - **Email**: `demo@trimrr.com`
  - **Password**: `password123`

---

## 🗂️ Repository Architecture

This repository maintains strict separation between two independently runnable applications:

```text
Trimrr-Enterprise-URL-Shortener/
├── backend/              # Standalone Java 21 + Spring Boot 3 REST API
│   ├── src/
│   ├── pom.xml
│   ├── Dockerfile
│   └── README.md
├── frontend/             # Standalone Next.js (App Router) + React 18 + TypeScript app
│   ├── src/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   ├── INTERVIEW_GUIDE.md
│   └── README.md
├── .github/workflows/ci.yml
├── docker-compose.yml
├── Dockerfile
└── README.md
```

- Removing `frontend/` does not affect `backend/`.
- Every service boundary communicates strictly over REST/JSON and multipart uploads.

---

## 📌 Core Platform Capabilities

1. **🔒 Password Shield**: Lock confidential links with salted **BCrypt** encryption. Visitors verify the passcode on a dedicated unlock screen (`/unlock/[code]`) before the destination URL is revealed.
2. **⏱️ Self-Destruct / Burner Links**: Enforce exact click limits (`maxClicks`) and UTC-normalized expiration timestamps (`expiresAt`). Both direct `/r/{code}` redirects and scanned QR codes stop consistently upon limit exhaustion.
3. **🎨 Custom Branded QR Studio**: Style foreground and background hex colors, dimensions (`250px`–`500px`), and ECC (`L`/`M`/`Q`/`H`) via Google ZXing in memory, and sync color themes straight to your managed short links.
4. **⚡ Sub-15ms Redirection Pipeline**: Positive + negative in-memory caching (`UrlCacheService`), Java 21 Virtual Threads, atomic SQL click counters, and `@Async` analytics logging keep redirect latency low at scale.
5. **📊 Workspace Dashboard & Analytics**: Search, filter (`All`, `Active`, `Protected`, `Burner`, `Paused/Expired`), sort, paginate, switch between Card and Table management views, and analyze city/device metrics with Recharts.

---

## 🗄️ Database Structure (Entity Relationships)

```mermaid
erDiagram
    USERS ||--o{ URLS : "creates & owns"
    URLS ||--o{ CLICKS : "receives"

    USERS {
        Long id PK
        String email "Unique login email"
        String password "BCrypt hash"
        String name
        Timestamp created_at
    }

    URLS {
        Long id PK
        String title
        String original_url
        String short_url "Unique 6-char code"
        String custom_url "Optional alias"
        String qr_code "Base64 PNG"
        String password "Optional BCrypt passcode"
        Integer max_clicks "Optional self-destruct limit"
        Integer click_count
        Boolean is_active
        Timestamp expires_at
    }

    CLICKS {
        Long id PK
        Long url_id FK
        String device
        String browser
        String os
        Timestamp created_at
    }
```

---

## 💻 Setup, Execution & Testing

See [`backend/README.md`](backend/README.md) and [`frontend/README.md`](frontend/README.md) for full details.

### 1. Start the Backend (`backend/`)

```bash
cd backend
mvn clean test         # Run unit & integration tests (H2 in PostgreSQL mode)
mvn spring-boot:run    # Starts on http://localhost:8080
```

### 2. Start the Frontend (`frontend/`)

```bash
cd frontend
cp .env.example .env.local
npm install
npm run typecheck      # TypeScript strict check
npm run lint           # ESLint (--max-warnings=0)
npm test               # Vitest unit suites
npm run build          # Production Next.js build
npm run dev            # Starts on http://localhost:3000
```

---

## ☁️ Production Deployment

- **Backend (Render / Docker)**: Deploy via root [`Dockerfile`](Dockerfile) or [`docker-compose.yml`](docker-compose.yml) with PostgreSQL credentials (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`), a strong `JWT_SECRET`, and `FRONTEND_URL`.
- **Frontend (Vercel)**: Import this repository with **Root Directory** set to `frontend`, and configure `NEXT_PUBLIC_API_BASE_URL` pointing to your deployed backend `/api` origin.

---

## 🎯 Interview Preparation

See [`frontend/INTERVIEW_GUIDE.md`](frontend/INTERVIEW_GUIDE.md) for a walkthrough of the Next.js App Router architecture, TypeScript contracts, JWT auth lifecycle, atomic burner click consistency, and Spring Boot integration.

---

## 👨‍💻 Project Developer

**Singuluri Hari Sai**
- **Live Application**: [https://trimrr-urlshortner.vercel.app/](https://trimrr-urlshortner.vercel.app/)
- **Backend API**: [https://url-shortner-1-2xvr.onrender.com](https://url-shortner-1-2xvr.onrender.com)
- **GitHub Repository**: [https://github.com/harisai-singuluri/Trimrr-Enterprise-URL-Shortener](https://github.com/harisai-singuluri/Trimrr-Enterprise-URL-Shortener)
