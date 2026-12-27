# Trimrr Frontend — Architecture & Interview Guide

This guide explains how the **Trimrr** Next.js + React + TypeScript frontend is engineered so you can confidently walk an interviewer through every layer using real examples from this codebase.

---

## 1. Why Next.js (App Router) Instead of a Plain SPA?

1. **Server vs. Client Component Boundaries**:
   - Content-heavy marketing pages (`src/app/page.tsx` and `src/app/features/page.tsx`) render on the server with zero unnecessary client hydration overhead.
   - Only interactive leaves like `ShortenPromptForm` (`src/components/landing/ShortenPromptForm.tsx`), `DashboardPage`, `QrStudioPage`, `LoginForm`, and `CreateLinkDialog` use `"use client"`.
2. **Built-in SEO Metadata & Optimized Fonts**:
   - `src/app/layout.tsx` configures Next.js `Metadata` (`title.template`, OpenGraph tags) and bundles self-hosted fonts (`Inter`, `Plus Jakarta Sans`, and `JetBrains Mono` via `@fontsource`), eliminating network latency and layout shift cleanly offline and online.
3. **File-System Routing with Static Priority**:
   - Known routes (`/auth`, `/dashboard`, `/features`, `/qr-studio`, `/link/[id]`, `/unlock/[code]`) automatically take precedence over the root catch-all dynamic route `src/app/[code]/page.tsx`.
4. **Integrated Local Dev Proxy**:
   - `next.config.mjs` forwards `/api/*`, `/r/*`, and `/uploads/*` to `http://127.0.0.1:8080` in development while remaining configurable via `NEXT_PUBLIC_API_BASE_URL` for Vercel deployments.

---

## 2. How TypeScript Improves Reliability

Strict mode (`"strict": true` and `"noUncheckedIndexedAccess": true` in `tsconfig.json`) enforces safety across three boundaries:

1. **API Contract Interfaces (`src/types/`)**:
   - `ShortUrl` (`src/types/url.ts`) models exact Spring Boot `UrlResponse` fields (`shortUrl`, `customUrl`, `maxClicks`, `hasPassword`, `isActive`, `isExpired`, `expiresAt`).
   - `User` and `AuthResponse` (`src/types/auth.ts`) type login and registration flows.
   - `ClickRecord` and `ClickEventPayload` (`src/types/click.ts`) match analytics DTOs.
2. **Generic Fetch Wrapper (`src/services/apiClient.ts`)**:
   - `apiClient<T>(endpoint, options)` enforces typed return values at every call site (`apiClient<ShortUrl[]>("/urls")`) and throws a typed `ApiError` carrying HTTP status codes and optional validation error maps.
3. **Typed Validation (`src/lib/validation.ts`)**:
   - Pure helper functions (`validateLoginForm`, `validateSignupForm`, `validateLinkForm`) return `Partial<Record<FieldKey, string>>` directly consumable by form components without runtime reflection overhead.

---

## 3. Component Architecture & Separation of Concerns

The codebase separates concerns into four clear layers:

| Layer | Directory | Responsibility |
|---|---|---|
| **Routes** | `src/app/` | Page composition, URL params (`useParams`, `useSearchParams`), auth guard placement |
| **Feature Components** | `src/components/` | Interactive UI (`CreateLinkDialog`, `EditLinkDialog`, `LinkCard`, charts) |
| **Domain Services** | `src/services/` | Network requests, request serialization, `cache: "no-store"`, error propagation |
| **Pure Utilities & Types** | `src/lib/`, `src/types/` | Validation rules, UTC date normalization, QR download helper, DTO types |

**Interview highlight:** Presentational components such as `LinkCard.tsx` never construct raw `fetch()` URLs or parse headers manually—they call typed functions in `urlService.ts`, keeping business/network changes localized to a single service module.

---

## 4. End-to-End Request Flow: Creating and Resolving a Link

### Step A — Link Creation (Authenticated Flow)
1. A visitor pastes a long URL into `ShortenPromptForm` (`src/components/landing/ShortenPromptForm.tsx`).
2. Submitting navigates to `/auth?createNew=...` (or `/dashboard?createNew=...` if logged in).
3. `AuthGuard` (`src/components/auth/AuthGuard.tsx`) verifies `useAuth().isAuthenticated`.
4. `CreateLinkDialog` reads `createNew`, validates inputs via `validateLinkForm`, converts local `datetime-local` values to UTC using `toUtcIsoString()` (`src/lib/date.ts`), and invokes `createUrl()` (`src/services/urlService.ts`).
5. `apiClient` attaches `Authorization: Bearer <jwt>` and sends `POST /api/urls` to Spring Boot, which saves the link, encodes any optional passcode with BCrypt, generates the ZXing QR PNG, and returns the created `ShortUrl`.
6. The frontend navigates directly to `/link/[id]`.

### Step B — Link & QR Resolution (Visitor Flow)
1. A visitor opens or scans `https://domain.com/my-code`, hitting `src/app/[code]/page.tsx`.
2. `resolveShortCode("my-code")` sends `GET /api/urls/resolve/my-code` with `cache: "no-store"`.
3. If `resolved.hasPassword === true`, the visitor is routed to `/unlock/my-code` (`src/app/unlock/[code]/page.tsx`), where `unlockProtectedUrl` posts to `POST /api/urls/unlock/{code}`.
4. If active and unlocked, `recordClickAndRedirect` (`src/services/clickService.ts`) parses device/OS/browser with `ua-parser-js`, awaits `POST /api/clicks` with `keepalive: true`, and only redirects (`window.location.href`) after the backend confirms the click claim.
5. **Why `await` + `keepalive: true` matters:** If a link has a 5-click limit, firing click telemetry without awaiting lets mobile browsers abort the request on redirect and lets the 6th visitor through. Waiting for the server's atomic claim guarantees direct short links and QR code scans enforce identical limits.

---

## 5. State Management & Async Handling

- **Global Auth State (`src/context/AuthContext.tsx`)**:
  - `AuthProvider` bootstraps session verification (`GET /api/auth/me`) on mount, exposes `user`, `isAuthenticated`, `loading`, `authReady`, `refreshUser`, and `signOut`.
  - If the backend responds `401` (expired/invalid JWT), `apiClient` automatically clears stale `localStorage` credentials so protected screens redirect cleanly to `/auth`.
- **Reusable Async Hook (`src/hooks/useAsyncAction.ts`)**:
  - Encapsulates `loading`, `error`, and `data` state around any async service function without stale closure bugs via refs.

---

## 6. Form Validation & Timezone Safety

- **Aligned Validation (`src/lib/validation.ts`)**: Mirrors backend Bean Validation and `UrlService` constraints directly in the client—validating emails, password lengths (`>= 6`), safe `http://`/`https://` protocols, custom alias rules (`^[a-zA-Z0-9_-]{3,50}$`, blocking reserved routes), future expiration timestamps, 4-char link passcodes, and integer `maxClicks` bounds (`1..1,000,000`).
- **Timezone Safety (`src/lib/date.ts`)**: `<input type="datetime-local">` values omit timezones; `toUtcIsoString()` normalizes them to UTC ISO strings (`...Z`) before calling Spring Boot, and `toLocalDateTimeInput()` restores UTC timestamps back to the user's browser timezone when editing in `EditLinkDialog`.

---

## 7. Full-Stack Spring Boot & Dashboard Design Notes

- **Dashboard Workspace (`WorkspaceShell`, `LinkTable`, `linkFilters.ts`)**: Pure filtering/sorting/pagination functions (`filterAndSortLinks`, `computeLinkFilterCounts`, `paginateList`) keep workspace transformations predictable and unit-tested while letting users toggle seamlessly between QR Cards and a dense Management Table.
- **Reusable Controls & Motion (`PasswordInput`, `motion.tsx`)**: A shared `PasswordInput` handles show/hide toggles cleanly across Login, Signup, Link Creation, and Unlock gates without duplicated state. `MotionConfig reducedMotion="user"` respects OS accessibility preferences across Framer Motion transitions.
- **Spring Boot Integrity (`UrlService` + `ClickRepository`)**: Deleting a link runs `clickRepository.deleteAllByUrlId(id)` inside a `@Transactional` boundary before removing the parent `Url` record, preventing foreign-key constraint failures when cleaning up tracked links.

