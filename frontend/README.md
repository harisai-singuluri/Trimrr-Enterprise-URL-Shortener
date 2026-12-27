# Trimrr Frontend (Next.js App Router + React 18 + TypeScript)

Standalone web client for the **Trimrr Enterprise URL Platform**, engineered with **Next.js 14 (App Router)**, **React 18**, **strict TypeScript**, **Tailwind CSS**, and **Framer Motion**. It runs independently and communicates cleanly via REST/JSON with the Java Spring Boot backend in `../backend`.

---

## Core Product Features

- **Short Link Creation & Custom Aliases**: Create random 6-character short codes or custom aliases (`3–50` URL-safe characters) with client and server validation.
- **Password Shield (`/unlock/[code]`)**: Lock sensitive URLs behind an optional passcode; visitors enter and verify the key before receiving the destination link.
- **Self-Destruct Burner Links & Scheduled Expiry**: Enforce optional `maxClicks` limits and local-timezone expiration dates (converted to UTC). Redirect tracking uses `await` + `keepalive: true` + `cache: "no-store"` so direct short URLs and QR scans respect exact usage caps.
- **Branded QR Code Studio (`/qr-studio`)**: Customize QR foreground dots, background colors, resolution (`250px` / `350px` / `500px`), and error correction (`L` / `M` / `Q` / `H`), export high-resolution PNGs, and sync colors directly back to saved short links.
- **Workspace Dashboard (`/dashboard`) & Link Analytics (`/link/[id]`)**: Search by title/alias/destination, filter by status (`All`, `Active`, `Protected`, `Burner`, `Paused/Expired`), sort (`Newest`, `Most Visited`, `Title A–Z`), toggle between Card and Table views, paginate results, pause/resume/edit/delete links, and inspect visitor city & device breakdowns via Recharts.
- **Authentication Flow (`/auth`)**: Tabbed Sign In & Create Account screens with show/hide password controls, optional multipart avatar upload, demo account quick-fill (`demo@trimrr.com` / `password123`), and persistent JWT Bearer session verification.

---

## How Next.js, React, and TypeScript Work Together

### 1. Next.js 14 (App Router & Rendering Strategy)
- **Server Components by Default**: Informational routes (`src/app/page.tsx` and `src/app/features/page.tsx`) render cleanly on the server without shipping unnecessary presentation JavaScript.
- **Targeted Client Boundaries (`"use client"`)**: Interactive islands (`ShortenPromptForm`, `Navbar`, `LoginForm`, `SignupForm`, `DashboardPage`, `LinkDetailPage`, `QrStudioPage`, `UnlockPage`, `[code]/page.tsx`) isolate hooks, DOM events, and `localStorage` cleanly.
- **Route Priority**: Static routes (`/auth`, `/dashboard`, `/features`, `/qr-studio`, `/link/[id]`, `/unlock/[code]`) resolve ahead of the dynamic root catch-all resolver `src/app/[code]/page.tsx`.
- **Self-Hosted Typography & Security Headers**: Self-hosted `@fontsource` fonts (`Inter`, `Plus Jakarta Sans`, `JetBrains Mono`) build cleanly offline/online without CLS, and `next.config.mjs` attaches `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, plus `/api`, `/r`, and `/uploads` proxy rewrites.

### 2. React 18 (Composition, Hooks & Motion)
- **`AuthContext` (`src/context/AuthContext.tsx`)**: Bootstraps session hydration (`GET /api/auth/me`) and exposes `user`, `isAuthenticated`, `loading`, `authReady`, `refreshUser`, and `signOut`.
- **Reusable Hooks (`src/hooks/`)**:
  - `useAsyncAction`: Manages loading/error/data state across typed API calls without stale-closure pitfalls.
  - `useCopyToClipboard`: Centralizes clipboard writes and automatic timer cleanup across cards, tables, link details, and QR Studio.
- **Framer Motion (`src/components/ui/motion.tsx`)**: Subtle page reveals and staggered grids wrapped in global `<MotionConfig reducedMotion="user">` inside `AppShell.tsx`.

### 3. Strict TypeScript (`tsconfig.json`)
- Configured with `"strict": true` and `"noUncheckedIndexedAccess": true`.
- Shared contracts in `src/types/` (`ShortUrl`, `User`, `ClickRecord`, `ApiError`) align directly with backend Spring Boot DTOs (`UrlResponse`, `UserResponse`, `ClickResponse`).
- Generic `apiClient<T>()` enforces compile-time response typing on every request and normalizes backend error payloads cleanly.

---

## Folder Structure

```text
frontend/
├── .env.example
├── .eslintrc.json
├── next.config.mjs
├── tailwind.config.ts
├── tsconfig.json
├── vitest.config.ts
└── src/
    ├── app/                  # App Router routes (/, /auth, /dashboard, /features, /qr-studio, /link/[id], /unlock/[code], /[code])
    ├── components/
    │   ├── analytics/        # DeviceBreakdownChart, LocationClicksChart (Recharts)
    │   ├── auth/             # AuthGuard, LoginForm, SignupForm
    │   ├── dashboard/        # WorkspaceShell, CreateLinkDialog, EditLinkDialog, LinkCard, LinkTable, QrColorFields
    │   ├── landing/          # ShortenPromptForm, StatusQueryBanner
    │   ├── layout/           # AppShell, Navbar (responsive mobile menu), Footer
    │   └── ui/               # Accessible Radix/Tailwind UI primitives + PasswordInput + Motion helpers
    ├── context/              # AuthProvider & useAuth
    ├── hooks/                # useAsyncAction, useCopyToClipboard
    ├── lib/                  # storage, validation, linkFilters, date, qr, cn
    ├── services/             # apiClient, authService, urlService, clickService
    ├── types/                # api.ts, auth.ts, click.ts, url.ts
    └── __tests__/            # Vitest unit suites
```

---

## Local Setup & Scripts

### Prerequisites
- Node.js `20+` and npm
- Running Java backend on `http://localhost:8080` (`cd ../backend && mvn spring-boot:run`)

### Environment Variables
Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

- `NEXT_PUBLIC_API_BASE_URL` — Defaults to `/api`. In production (Vercel), set this to your backend API URL (for example `https://url-shortner-1-2xvr.onrender.com/api`).
- `BACKEND_INTERNAL_URL` — Optional dev/server rewrite target (defaults to `http://127.0.0.1:8080` locally, or `https://url-shortner-1-2xvr.onrender.com` on Vercel).

### Commands

```bash
npm install
npm run dev          # Start development server at http://localhost:3000
npm run typecheck    # Strict TypeScript check (tsc --noEmit)
npm run lint         # ESLint check (--max-warnings=0)
npm test             # Run Vitest unit test suites
npm run build        # Build Next.js production app
npm run start        # Serve production build locally
```

---

## Vercel Deployment

1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. Add environment variable `NEXT_PUBLIC_API_BASE_URL` set to `https://url-shortner-1-2xvr.onrender.com/api` (or your deployed backend URL).
3. Deploy cleanly with the Next.js framework preset.
