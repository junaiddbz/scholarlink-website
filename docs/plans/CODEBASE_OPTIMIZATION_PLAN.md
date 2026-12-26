# Scholarlink Codebase Optimization & Architecture Plan (`CODEBASE_OPTIMIZATION_PLAN.md`)

> **Status:** Completed — **Chunks O1–O6 ✅**.  
> **Pre-Deployment Advantage:** Because Scholarlink is not deployed yet, we can consolidate routes cleanly (`/portal/admin`, `/portal/tutor`) and remove obsolete legacy redirect shims without maintaining backward-compatibility baggage.

---

## 1. Executive Summary

This plan organizes all architectural, performance, security, and maintainability optimizations into **6 independent, low-risk chunks (`O1`–`O6`)**. Every chunk leaves the application green (`npx tsc --noEmit`, `npm run lint`, and live route checks) so you can execute them sequentially or pick only the chunks you want.

```mermaid
flowchart LR
  O1["Chunk O1\nUnified /portal/* Tree\n& Legacy Shim Cleanup"] --> O2["Chunk O2\nApp Router (site) Layout\n& Global Error Boundary"]
  O2 --> O3["Chunk O3\nLazyMotion, Asset Compression\n& Package Imports"]
  O3 --> O4["Chunk O4\nSecurity Headers &\nPublic API Rate-Limiting"]
  O4 --> O5["Chunk O5\nShared Google Auth &\nCloudinary Upload Helpers"]
  O5 --> O6["Chunk O6\nMonolith Splitting &\nESLint CLI Migration"]
```

---

## 2. Target Route Architecture (After Chunk O1 & O2)

```text
app/
├── layout.tsx                      # Root HTML, fonts, ThemeProvider, LazyMotion, JsonLd
├── error.tsx                       # Global branded error boundary (NEW)
├── not-found.tsx                   # Branded 404 page
├── robots.ts                       # Single clean Disallow: /portal & /api/
├── sitemap.ts                      # Public acquisition routes only
│
├── (site)/                         # Public Route Group (URLs unchanged!)
│   ├── layout.tsx                  # Shared skip-link, Header, Footer, BackToTop, MobileBar
│   ├── page.tsx                    # /
│   ├── academic-tutoring/page.tsx  # /academic-tutoring
│   ├── courses/page.tsx            # /courses
│   ├── tutors/page.tsx             # /tutors
│   ├── reviews/page.tsx            # /reviews
│   ├── admissions/page.tsx         # /admissions
│   ├── request-tutor/page.tsx      # /request-tutor
│   ├── become-a-tutor/page.tsx     # /become-a-tutor
│   ├── leave-review/page.tsx       # /leave-review
│   ├── about/page.tsx              # /about
│   └── privacy/page.tsx            # /privacy
│
└── portal/                         # Unified Non-Public Portal Namespace
    ├── layout.tsx                  # Shared robots: noindex, nofollow for ALL portals
    ├── page.tsx                    # /portal (Unified Portal Gateway)
    ├── tutor/page.tsx              # /portal/tutor (Tutor Portal)
    └── admin/
        ├── login/page.tsx          # /portal/admin/login (Lean — NO AdminProvider!)
        └── (studio)/
            ├── layout.tsx          # AdminProvider + Studio wrapper only for authenticated pages
            ├── page.tsx            # /portal/admin (Dashboard)
            ├── programs/page.tsx   # /portal/admin/programs
            ├── tutors/page.tsx     # /portal/admin/tutors
            ├── reviews/page.tsx    # /portal/admin/reviews
            └── announcements/page.tsx
```

---

## 3. Chunk-by-Chunk Implementation Plan

### Chunk O1 — Unified `/portal/*` Consolidation & Legacy Shim Cleanup
**Goal:** Establish one clean non-public URL namespace (`/portal`, `/portal/tutor`, `/portal/admin/*`), isolate `AdminProvider` away from the login screen, and delete pre-launch legacy redirect stubs.

- [ ] **Create shared portal boundary (`app/portal/layout.tsx`):**
  - Enforce `robots: { index: false, follow: false, nocache: true }` once for every route under `/portal/*`.
- [ ] **Move Tutor Portal:** `app/tutor-portal/page.tsx` → `app/portal/tutor/page.tsx`.
- [ ] **Move Admin Portal & isolate `AdminProvider`:**
  - Move `app/admin/login/page.tsx` → `app/portal/admin/login/page.tsx` (runs without `<AdminProvider>` overhead).
  - Move authenticated pages (`page.tsx`, `programs/`, `tutors/`, `reviews/`, `announcements/`) into `app/portal/admin/(studio)/` with `app/portal/admin/(studio)/layout.tsx` wrapping `<AdminProvider>`.
- [ ] **Centralize Portal Route Constants (`lib/portal-routes.ts`):**
  - Export `PORTAL_ROUTES` (`hub`, `tutor`, `admin`, `adminLogin`, `adminPrograms`, `adminTutors`, `adminReviews`, `adminAnnouncements`) so zero hardcoded `/admin` or `/tutor-portal` strings drift across components.
  - Update all references in `portal-hub.tsx`, `admin-shell.tsx`, `admin-guard.tsx`, `admin-topbar.tsx`, `admin-persistence.ts`, `tutors-view.tsx`, `become-tutor-view.tsx`, `tutor-applications-panel.tsx`, and admin studio pages.
- [ ] **Collapse Prefix Checks to One Rule:**
  - `components/layout/mobile-bar.tsx`: replace `/tutor-portal` + `/portal` checks with `pathname.startsWith("/portal")`.
  - `components/layout/desktop-whatsapp.tsx`: replace `/admin` + `/portal` + `/tutor-portal` checks with `pathname.startsWith("/portal")`.
  - `app/robots.ts`: simplify `disallow` to `["/portal", "/portal/", "/api/"]`.
- [ ] **Remove Pre-Launch Legacy Shims (Zero External Traffic Yet):**
  - Delete `app/admin/courses/page.tsx`, `app/admin/categories/page.tsx`, `app/tutoring/page.tsx`, `app/programs/page.tsx`, `app/api/courses/[id]/plan/route.ts`, and obsolete `redirects()` in `next.config.ts`.
  - Remove `/programs` fallback branches from `mobile-bar.tsx`, `program-hub.tsx`, and `program-modal.tsx`.
  - *(Note: Backend API paths `/api/admin/*` and `/api/tutor-portal/*` stay unchanged for stability.)*

**Verification:** `tsc --noEmit`, `npm run lint`, and live `200 OK` checks on `/portal`, `/portal/tutor`, `/portal/admin/login`, `/robots.txt`, plus confirm zero broken references to old paths via codebase grep.

---

### Chunk O2 — Public Route Group (`app/(site)/layout.tsx`) & Global Error Boundary
**Goal:** Eliminate duplicated Header/Footer/Skip-Link boilerplate across 11+ public pages, prevent Header/Footer remounting during navigation, and add a branded runtime error boundary.

- [ ] **Create `app/(site)/layout.tsx`:**
  - Renders skip-to-main link, `<Header />`, `<main id="main-content" tabIndex={-1}>`, `<Footer />`, `<BackToTop />`, and `<MobileBar />` once.
  - *(Note: `MobileBar` already self-hides on `/admissions`, `/request-tutor`, `/leave-review`, `/become-a-tutor`, and `/portal*`, so keeping it in `(site)/layout.tsx` preserves exact current behavior automatically.)*
- [ ] **Move all 11 public routes into `app/(site)/`:**
  - `page.tsx`, `academic-tutoring/`, `courses/`, `tutors/`, `reviews/`, `admissions/`, `request-tutor/`, `become-a-tutor/`, `leave-review/`, `about/`, `privacy/`.
  - Strip repeated `<Header />`, `<Footer />`, `<BackToTop />`, `<MobileBar />`, and skip-link markup from every moved `page.tsx`.
- [ ] **Add Global Branded `app/error.tsx`:**
  - Matches `app/not-found.tsx` styling (Scholarlink Navy / Dark Mode) with a **"Try Again"** (`reset()`) button and **"Back to Home"** link so unexpected runtime/Firestore failures fail gracefully.

**Verification:** `tsc --noEmit`, `npm run lint`, and live `200 OK` verification across every public route.

---

### Chunk O3 — Frontend Bundle, Motion & Static Asset Optimization
**Goal:** Cut client JavaScript payload on every route, speed up dev compilation, and eliminate oversized static brand assets.

- [ ] **Adopt `<LazyMotion features={domAnimation} strict>`:**
  - Wrap `ThemeProvider` / `RootLayout` once in `<LazyMotion features={domAnimation} strict>` and migrate `motion.*` imports to `m.*` across animated components (~40–50% smaller `framer-motion` runtime).
- [ ] **Remove Framer Motion From Global Scroll Chrome:**
  - Convert `components/layout/back-to-top.tsx` and `components/layout/scroll-progress.tsx` to pure CSS transforms/opacity transitions so global layout chrome ships zero motion-library overhead.
- [ ] **Optimize `next.config.ts` Package Imports:**
  - Add `experimental: { optimizePackageImports: ["lucide-react", "framer-motion"] }`.
- [ ] **Compress Oversized Public Brand Assets:**
  - Resize & optimize `public/assets/brand/logo.png` (`228 KB` → `~15 KB`) and `logo-dark.png` (`121 KB` → `~12 KB`) at crisp retina resolution (`160×160px`, displayed at `40×40px`).
  - Audit the single remaining raw `<img>` tag (`components/reviews/leave-review-form.tsx:1267`) and confirm blob-preview safety.
  - *(Optional manual follow-up)* Compress `public/assets/docs/prospectus.pdf` (`6.6 MB` → `~1.5–2 MB`) when finalizing the prospectus before launch.

**Verification:** `tsc --noEmit`, `npm run lint`, `npm run build` (compare First Load JS before vs. after!).

---

### Chunk O4 — Security Headers & Public Write API Rate-Limiting
**Goal:** Harden the production HTTP surface and protect Firestore & Cloudinary free-tier quotas from spam or automated abuse.

- [ ] **Add Security Headers in `next.config.ts`:**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- [ ] **Add Lightweight Rate-Limiting & Origin Check (`lib/rate-limit.ts`):**
  - Sliding-window per-IP limiter (in-memory per runtime instance with clean `429 Too Many Requests` + `Retry-After` response) + same-origin check on mutating requests.
  - Apply to public write/signing endpoints:
    - `POST /api/tutor-applications`
    - `POST /api/reviews/submit`
    - `POST /api/reviews/sign-upload`
    - `POST /api/tutor-portal/sign-upload`
    - `POST /api/admin/session` (brute-force login throttle)

**Verification:** `tsc --noEmit`, `npm run lint`, inspect live response headers on `http://localhost:3000`, and test `429` behavior on rapid requests.

---

### Chunk O5 — Shared Client Primitives (Google Auth & Cloudinary Uploads)
**Goal:** Eliminate verbatim duplicated code across 4+ forms and admin panels.

- [ ] **Extract Shared Google Auth Primitive:**
  - Create `lib/firebase-google-auth.ts` (standardized `GoogleAuthProvider` popup sign-in + friendly error normalization for popup-closed / network / domain errors).
  - Create `components/auth/google-sign-in-button.tsx` (single reusable Google brand button + spinner state).
  - Replace duplicated SVG & popup auth logic in:
    - `components/tutors/become-tutor-view.tsx`
    - `components/tutors/tutor-update-form.tsx`
    - `components/reviews/leave-review-form.tsx`
- [ ] **Extract Shared Cloudinary Client Uploader (`lib/cloudinary-client.ts`):**
  - Unify file type/size validation, signing endpoint call, `FormData` upload to Cloudinary, and structured error handling (`uploadSignedImage()`, `uploadSignedPdf()`).
  - Adopt across `program-pdf-uploader.tsx`, `leave-review-form.tsx`, `tutor-update-form.tsx`, and admin image upload flows.

**Verification:** `tsc --noEmit`, `npm run lint`, and live smoke test on `/portal/tutor`, `/become-a-tutor`, and `/leave-review`.

---

### Chunk O6 — Large-File Decomposition & ESLint CLI Modernization
**Goal:** Break down 1,000+ line monolithic files to reduce React re-render scope, speed up Fast Refresh, and prepare cleanly for Next.js 16.

- [ ] **Decompose Monolithic Public Forms (Cohesive Sub-Modules):**
  - `components/reviews/leave-review-form.tsx` (`1,287` lines) → extract invite banner, media attachment section, and review preview card.
  - `components/admissions/tutor-request-form.tsx` (`1,094` lines) → extract WhatsApp message builder utility (`lib/tutor-request.ts`) + step sections.
  - `components/tutors/tutor-update-form.tsx` (`937` lines) → extract auth/unregistered gate component + live tutor preview card.
- [ ] **Decompose Monolithic Admin Pages:**
  - `app/portal/admin/tutors/page.tsx` (`1,327` lines) → extract `TutorEditorDrawer` and `TutorListCard`.
  - `app/portal/admin/programs/page.tsx` (`1,218` lines) → extract `ProgramListCard` and bulk-action toolbar.
- [ ] **Migrate Deprecated `next lint` to ESLint 9 CLI:**
  - Replace `"lint": "next lint"` with modern ESLint flat config (`eslint.config.mjs`) so `npm run lint` runs cleanly with zero deprecation warnings.

**Verification:** `tsc --noEmit`, `npm run lint`, full `npm run build`, and route smoke tests across public and portal pages.

---

## 4. Recommended Execution Order

| Priority | Chunk | Effort | Payoff |
|---|---|---|---|
| **1** | **Chunk O1** — `/portal/*` Consolidation & Dead Shim Cleanup | Medium | Spotless URL architecture + removes dead files early |
| **2** | **Chunk O2** — `app/(site)/layout.tsx` & `app/error.tsx` | Small | Cuts 200+ lines of boilerplate + persistent Header/Footer |
| **3** | **Chunk O3** — `LazyMotion`, Asset Compression & `optimizePackageImports` | Small–Medium | Measurable JS & image KB savings on every page load |
| **4** | **Chunk O4** — Security Headers & API Rate-Limiting | Small | Production security & free-tier quota protection |
| **5** | **Chunk O5** — Shared Google Auth & Cloudinary Client Helpers | Small | Removes verbatim duplication across 4+ forms |
| **6** | **Chunk O6** — Monolith Decomposition & ESLint CLI Upgrade | Medium | Faster re-renders, cleaner maintenance, Next 16 ready |
