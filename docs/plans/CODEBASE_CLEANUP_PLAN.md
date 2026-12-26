# Scholarlink Codebase Cleanup, Reorganization & SEO Plan (`CODEBASE_CLEANUP_PLAN.md`)

> **Core Rule:** Zero visual or behavioral regressions on the website. Every refactoring chunk restructures files, removes dead code, optimizes assets, and strengthens technical SEO while keeping every page, route, and Firestore record working identically.

---

## 1. Current Audit Findings

### Why `app/icon.png`, `app/apple-icon.png`, and `app/favicon.ico` Are in `app/`
- In **Next.js App Router**, `app/favicon.ico`, `app/icon.png`, `app/apple-icon.png`, `app/manifest.ts`, `app/robots.ts`, and `app/sitemap.ts` are **framework-reserved Metadata File Conventions**.
- Next.js automatically wires them into `<link rel="icon">`, `<link rel="apple-touch-icon">`, `/manifest.webmanifest`, `/robots.txt`, and `/sitemap.xml` **only when placed directly inside `app/`**.
- **Decision:** Keep those 3 reserved icon files in `app/` (standard Next.js convention), while moving **all 22 loose files in `public/`** into a clean `public/assets/` hierarchy.

### Root Clutter & Dead Code Found
1. **Root directory clutter:**
   - Temporary implementation plans sitting in repo root (`ADMIN_PLAN.md`, `REVIEWS_PLAN.md`, `TUTOR_ECOSYSTEM_PLAN.md`).
   - Build cache file `tsconfig.tsbuildinfo` sitting untracked/unignored at root.
   - `README.md` outdated relative to the new Tutor Portal, Reviews, Cloudinary, and Admin Studio features.
2. **Dead code left over from earlier iterations:**
   - `TutorInviteConfig` in `lib/tutors.ts` and 5 unused functions (`getTutorInvite`, `getOrCreateTutorInvite`, `rotateTutorInvite`, `setTutorInviteActive`, `verifyTutorInviteToken`) in `lib/catalog-store.ts` — superseded by Google Sign-In + `accountEmail` in Chunk T2.
   - 1 remaining ESLint warning (`<img>` tag in `components/review-modal.tsx:275`).
3. **Flat / Oversized Directories & Files:**
   - `public/` has 22 loose files at top level (`hero_bg*.mp4`, `hero_bg*.webp`, `logo*.png`, `icon-*.png`, `og-image.png`, `prospectus.pdf`, plus old `placeholders/faculty-*.svg` filenames).
   - `components/` has 30 flat `.tsx` files mixed together across layout, homepage, courses, tutors, reviews, admissions, and about.
   - `lib/catalog-store.ts` is 818 lines handling 5 unrelated domains (catalog, tutors, reviews, announcements, hiring).
   - `app/admin/tutors/page.tsx` (1,480 lines) and `app/admin/reviews/page.tsx` (1,152 lines) can extract reusable panels to stay lean and maintainable.
4. **Technical SEO Gaps (zero visual changes):**
   - `app/robots.ts` should also disallow `/tutor-portal`.
   - Missing structured JSON-LD rich schemas on `/reviews` (`AggregateRating` + `Review[]`), `/tutors` (`ItemList` of `Person`), and `/become-a-tutor` (`WebPage` / recruitment metadata).

---

## 2. Target Clean Folder Architecture

```text
Scholarlink/
├── app/                          # Next.js App Router (pages, API routes, reserved metadata files)
│   ├── favicon.ico               # Next.js reserved metadata convention
│   ├── icon.png                  # Next.js reserved metadata convention
│   ├── apple-icon.png            # Next.js reserved metadata convention
│   ├── manifest.ts / robots.ts / sitemap.ts
│   ├── fonts/                    # Self-hosted Inter & Montserrat .woff2
│   ├── admin/                    # Admin Studio pages
│   ├── api/                      # Public & Admin API routes
│   └── (public pages)/           # /, /courses, /tutors, /reviews, /admissions, /request-tutor, /leave-review, /become-a-tutor, /tutor-portal, /about, /privacy
│
├── components/                   # Grouped cleanly by domain
│   ├── layout/                   # header, footer, mobile-bar, desktop-whatsapp, back-to-top, page-banner, scroll-progress, theme-provider, json-ld
│   ├── home/                     # hero, announcement-rail, course-catalog, review-teaser, admissions
│   ├── courses/                  # course-card, course-grid, course-modal
│   ├── tutors/                   # tutors, tutors-view, tutor-modal, tutor-update-form, become-tutor-view
│   ├── reviews/                  # reviews-view, review-card, review-modal, leave-review-form
│   ├── admissions/               # admissions-hub, admissions-faq, tutor-request-form
│   ├── about/                    # about-view
│   └── admin/                    # admin-context, admin-shell, admin-guard, admin-editor-drawer, admin-topbar, tutor-applications-panel, tutor-submissions-panel, review-invites-panel
│
├── hooks/                        # Client data hooks (catalog, tutors, reviews, announcements)
│
├── lib/                          # Domain logic & server modules
│   ├── store/                    # Split Firestore repositories
│   │   ├── cache.ts              # Shared TTL cache + audit helpers
│   │   ├── catalog.ts            # Categories & Courses
│   │   ├── tutors.ts             # Tutors, Submissions, Applications & Hiring config
│   │   ├── reviews.ts            # Reviews & Review Invites
│   │   └── announcements.ts      # Announcements
│   ├── catalog-store.ts          # Clean barrel re-export (zero breaking imports)
│   ├── firebase-admin.ts / firebase-client.ts
│   ├── admin-auth.ts / admin-client.ts / admin-persistence.ts
│   ├── cloudinary.ts / seo.ts / utils.ts
│   └── courses.ts / tutors.ts / reviews.ts / announcements.ts
│
├── public/
│   └── assets/                   # All static public media grouped cleanly
│       ├── brand/                # logo.png, logo-dark.png, icon-192.png, icon-512.png, og-image.png
│       ├── hero/                 # hero_bg*.mp4 & hero_bg*.webp
│       ├── placeholders/         # tutor-male.svg, tutor-female.svg
│       └── docs/                 # prospectus.pdf
│
├── docs/
│   └── plans/                    # Archived completed MD plans (keeps repo root spotless)
│
├── next.config.ts / tailwind.config.ts / tsconfig.json / package.json / README.md
```

---

## 3. Execution Chunks (5 Doable, Zero-Regression Chunks)

### Chunk C1 — Root Cleanup, Dead Code Removal & Zero-Warning Lint ✅
- [x] Move completed plan markdown files (`ADMIN_PLAN.md`, `REVIEWS_PLAN.md`, `TUTOR_ECOSYSTEM_PLAN.md`) into `docs/plans/`.
- [x] Add `tsconfig.tsbuildinfo` to `.gitignore` and remove the stale root file.
- [x] Delete unused tutor invite-token code (`TutorInviteConfig` in `lib/tutors.ts` and `getTutorInvite` / `getOrCreateTutorInvite` / `rotateTutorInvite` / `setTutorInviteActive` / `verifyTutorInviteToken` in `lib/catalog-store.ts`).
- [x] Resolve the last remaining ESLint warning (`components/review-modal.tsx:275` `<img>` → Next `<Image />` or clean unoptimized Image).
- [x] Verify: `npx tsc --noEmit` (0 errors) + `npm run lint` (**0 errors, 0 warnings**).

### Chunk C2 — Organize Public Assets into `public/assets/` ✅
- [x] Move `public/hero_bg*.mp4` & `public/hero_bg*.webp` → `public/assets/hero/` and update `getHeroMedia()` in `app/page.tsx`.
- [x] Move `public/logo.png`, `public/logo-dark.png`, `public/icon-192.png`, `public/icon-512.png`, `public/og-image.png` → `public/assets/brand/` and update references in `header.tsx`, `footer.tsx`, `admin-shell.tsx`, `app/manifest.ts`, `lib/seo.ts`.
- [x] Move & rename `public/placeholders/faculty-*.svg` → `public/assets/placeholders/tutor-male.svg` & `tutor-female.svg` and update references in `lib/tutors.ts`, `tutor-update-form.tsx`, and `app/admin/tutors/page.tsx`.
- [x] Move `public/prospectus.pdf` → `public/assets/docs/prospectus.pdf` and update download links (`footer.tsx`, `admissions*.tsx`).
- [x] Verify: Every image, video, poster, icon, placeholder, and PDF returns HTTP `200` on live dev server with zero `404`s.

### Chunk C3 — Split `lib/catalog-store.ts` into Domain Repositories (`lib/store/`) ✅
- [x] Extract `lib/store/cache.ts`, `lib/store/catalog.ts`, `lib/store/tutors.ts`, `lib/store/reviews.ts`, and `lib/store/announcements.ts`.
- [x] Turn `lib/catalog-store.ts` into a clean barrel export so all existing imports keep working cleanly with zero churn.
- [x] Verify: `npx tsc --noEmit`, `npm run lint`, and live API read checks (`/api/courses`, `/api/tutors`, `/api/reviews`, `/api/announcements`, `/api/categories` → `200`).

### Chunk C4 — Group `components/` by Feature Domain & Slim Oversized Admin Pages ✅
- [x] Organize flat `components/*.tsx` into domain folders: `layout/`, `home/`, `courses/`, `tutors/`, `reviews/`, `admissions/`, `about/`, and `admin/`.
- [x] Update all component imports cleanly across `app/` and `components/`.
- [x] Extract `components/admin/tutor-submissions-panel.tsx` from `app/admin/tutors/page.tsx` and `components/admin/review-invites-panel.tsx` from `app/admin/reviews/page.tsx` so admin pages are concise and maintainable.
- [x] Verify: `npx tsc --noEmit`, `npm run lint`, zero broken imports, and live HTTP `200` across all public and admin routes.

### Chunk C5 — Final Technical SEO Optimization, README Refresh & Production Build ✅
- [x] **Robots & Indexing:** Update `app/robots.ts` to also disallow `/tutor-portal` (internal staff portal).
- [x] **Rich Structured Data (`lib/seo.ts`):**
  - Add `buildReviewsJsonLd(reviews)` (`AggregateRating` + `Review[]`) and render on `/reviews` using live server-fetched published reviews.
  - Add `buildTutorsJsonLd(tutors)` (`ItemList` of `Person` tutor profiles) and render on `/tutors`.
  - Add `buildBecomeTutorJsonLd()` (`WebPage` + teaching opportunity metadata) on `/become-a-tutor`.
- [x] **Metadata & Canonical Audit:** Audit every public page (`title`, `description`, `canonical`, OpenGraph, Twitter card, `h1` hierarchy, `alt` text).
- [x] **Documentation:** Refresh `README.md` with the finalized architecture map, local setup, Firebase/Cloudinary/Vercel environment variables, and admin operations guide.
- [x] **Final Verification:** Full `npx tsc --noEmit`, `npm run lint` (0 errors, 0 warnings), `npm run build` (all routes passing), and live route & asset smoke test.
