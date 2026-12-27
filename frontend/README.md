# Trimrr Frontend

Standalone web client for the **Trimrr Enterprise URL Platform**, built with **Next.js (App Router)**, **React 18**, **TypeScript**, and **Tailwind CSS**. It connects via REST/JSON to the independent Java Spring Boot backend inside `../backend`.

## Architecture Overview

The frontend and backend live in completely separate directories and deploy independently:

```text
├── backend/     # Spring Boot 3 REST API (JWT Auth, Postgres/H2, ZXing QR Engine)
└── frontend/    # Next.js App Router + React + TypeScript client
```

- Removing or replacing `frontend/` has zero impact on `backend/`.
- All server communication happens through a typed HTTP layer (`src/services/`) and shared TypeScript domain interfaces (`src/types/`).

## Technology Stack

- **Next.js 14 (App Router)** — File-system routing, Server Components (`app/page.tsx`, `app/features/page.tsx`), automatic code splitting, and self-hosted fonts (`@fontsource-variable/inter`, `@fontsource-variable/plus-jakarta-sans`, `@fontsource/jetbrains-mono`).
- **React 18** — Component composition, Context-backed auth state (`AuthContext`), and strict hooks boundaries (`"use client"` only on interactive subtrees).
- **TypeScript (`strict: true`)** — Typed API payloads, responses, validation errors, and Radix UI wrappers.
- **Tailwind CSS & Radix UI** — Pure-white commercial SaaS layout with accessible Dialog, DropdownMenu, Tabs, and Accordion primitives.
- **Recharts** — Responsive location line charts and device-type breakdown pie charts.
- **Vitest** — Fast unit test suite covering API client normalization, auth session management, URL/click service contracts, date helpers, and form validation.

## Folder Structure

```text
frontend/
├── .env.example
├── INTERVIEW_GUIDE.md
├── next.config.mjs            # Security headers and /api, /r, /uploads dev rewrites
├── tailwind.config.ts
├── tsconfig.json
└── src/
    ├── app/
    │   ├── layout.tsx         # Root font setup, metadata, AuthProvider, AppShell
    │   ├── page.tsx           # Landing page (Server Component + ShortenPromptForm)
    │   ├── auth/page.tsx      # Sign In & Create Account tabs
    │   ├── dashboard/page.tsx # Auth-guarded link workspace & metrics
    │   ├── features/page.tsx  # Security & redirect architecture overview
    │   ├── qr-studio/page.tsx # Branded QR customizer & PNG exporter
    │   ├── link/[id]/page.tsx # Link edit/pause/delete controls + analytics charts
    │   ├── unlock/[code]/page.tsx # Password Shield unlock screen
    │   └── [code]/page.tsx    # Public short-code resolver & redirect handler
    ├── components/            # Grouped UI primitives, layout shell, auth & dashboard dialogs
    ├── context/               # Client AuthProvider + useAuth() hook
    ├── hooks/                 # useAsyncAction generic async state hook
    ├── lib/                   # Validation rules, UTC date codecs, QR download & cn helper
    ├── services/              # Fetch-based API modules isolated from UI components
    ├── types/                 # Request/response TypeScript interfaces
    └── __tests__/             # Vitest unit test suites
```

## Setup and Local Execution

### 1. Start the Backend API

From `../backend`, ensure the Spring Boot server is running on port `8080`:

```bash
cd ../backend
mvn spring-boot:run
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Available variables:

- `NEXT_PUBLIC_API_BASE_URL` — Defaults to `/api`. Locally Next.js proxies `/api/*` via `next.config.mjs`. In production (Vercel), set this to your backend API origin such as `https://your-backend.onrender.com/api`.
- `BACKEND_INTERNAL_URL` — Server-side proxy target used by `next.config.mjs` during local development (defaults to `http://127.0.0.1:8080`).

### 3. Install & Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server on port `3000` |
| `npm run build` | Create production Next.js bundle |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run strict `tsc --noEmit` check |
| `npm run lint` | Run ESLint with `--max-warnings=0` |
| `npm test` | Run Vitest unit tests |

## API Integration Contracts

| Frontend Service | Endpoint(s) | Notes |
|---|---|---|
| `authService.ts` | `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me` | Stores JWT in `localStorage` and attaches `Authorization: Bearer <token>` on authenticated calls |
| `urlService.ts` | `GET/POST /api/urls`, `GET/PUT/DELETE /api/urls/{id}`, `PUT /api/urls/{id}/status` | Full CRUD, color updates, pause/resume toggle |
| `urlService.ts` | `GET /api/urls/resolve/{code}`, `POST /api/urls/unlock/{code}`, `GET /api/urls/preview-qr` | Uses `cache: "no-store"` on resolve so burner click caps stay consistent |
| `clickService.ts` | `POST /api/clicks`, `GET /api/clicks/url/{id}`, `GET /api/clicks/urls?ids=...` | Sends `keepalive: true` and awaits click claim before navigating |

## Production Deployment (Vercel)

1. Import the repository into Vercel and set **Root Directory** to `frontend`.
2. Add environment variable `NEXT_PUBLIC_API_BASE_URL` pointing to your deployed Java backend API origin (for example `https://your-backend.onrender.com/api`).
3. Deploy with the automatically detected Next.js framework preset.
