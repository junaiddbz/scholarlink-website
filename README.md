# Scholarlink Online Tutors (Next.js 15)

Full-stack production web application for **Scholarlink Online Tutors** — combining an editorial parent-facing marketing site, ISR + SWR Firestore-backed catalog, Google-verified parent/student reviews with Cloudinary media uploads, a Google-verified Tutor Portal, a 2-step "Become a Tutor" application funnel with mandatory CV uploads, and a mobile-first Admin Studio.

**Live Site:** https://scholarlinktutors.com

---

## Tech Stack

- **Framework:** Next.js 15 (App Router + Turbopack dev) · React 19 · TypeScript
- **Styling & Motion:** Tailwind CSS v3 · Framer Motion (`LazyMotion`) · Lucide Icons · Custom Light Mode & Warm Obsidian / Champagne Gold Dark Mode
- **Fonts:** Self-hosted `Inter` & `Montserrat` variable `.woff2` (`next/font/local`)
- **Database & Auth:** Firebase Auth (Google Sign-In + Email/Password for allowlisted Admins; Google Sign-In for Reviewers, Tutors & Applicants) · Firebase Admin SDK (3-hour HttpOnly session cookies) · Cloud Firestore
- **Media & Document Storage:** Cloudinary signed direct uploads (review photos/videos, tutor photos, course syllabus PDFs, and applicant CV documents)

---

## Key Features & Routes

### Public Site (`app/(site)/`)
- `/` — Multi-video hero reel, kinetic trust ribbon, rotating announcements, Academic Tutoring & Specialized Courses showcase, Academy Heads leadership section, verified family reviews, and scroll-linked Admissions timeline.
- `/academic-tutoring` & `/courses` — Filterable tutoring & specialized course catalog with detail modals, downloadable branded syllabus PDFs, and `ItemList` JSON-LD.
- `/tutors` & `/tutors/[id]` — Vetted Lead Tutors & Subject Tutors directory plus dedicated tutor profile pages with qualifications, verified review stats, CV previews, and `Person` JSON-LD.
- `/reviews` & `/leave-review` — Verified parent/student testimonials with photo/video/YouTube media, `AggregateRating` JSON-LD, and Google-authenticated review submission (including single-use admin invite links).
- `/admissions` & `/request-tutor` — Rolling admissions guide, `FAQPage` JSON-LD, and 3-step tutor request form with 1-tap WhatsApp follow-up.
- `/become-a-tutor` — Simplified 2-step Google-authenticated tutor application funnel with mandatory CV document upload (PDF/Word/Image) or CV/LinkedIn link, live hiring strip, and "Also Submit on WhatsApp" fast-track.
- `/about` & `/privacy` — Academy overview and privacy policy.

### Internal Portals (`app/portal/`)
- `/portal` — Unified portal launcher (`noindex`, disallowed in `robots.txt`).
- `/portal/tutor` — Google-authenticated self-service portal locked to each tutor's admin-registered `accountEmail`.
- `/portal/admin` & `/portal/admin/login` — Mobile-first Admin Studio secured by HttpOnly 3-hour session cookies (`ADMIN_EMAILS` allowlist with Google Sign-In + Email/Password + Forgot Password). Includes swipe-enabled mobile navigation, live pending badges, tutor request desk, review moderation & invite links, announcements, programs & PDF syllabi, tutor ranking & approval diffs, and recruitment applications with Hiring Settings and authenticated CV previews.

---

## Project Structure

```text
Scholarlink/
├── app/
│   ├── (site)/                 # Public App Router pages + loading.tsx
│   ├── portal/                 # Unified Portal Hub, Tutor Portal, Admin Studio & Login
│   ├── api/                    # Public & Admin API routes (sessions, CRUD, signed uploads, PDF/CV proxies)
│   ├── fonts/                  # Self-hosted Inter & Montserrat .woff2
│   └── manifest.ts / robots.ts / sitemap.ts
├── components/
│   ├── layout/                 # Header, Footer, PageBanner, MobileBar, ScrollProgress, ThemeProvider, JsonLd
│   ├── home/                   # Hero, HomeAmbientShell, TrustRibbon, AnnouncementRail, ProgramCatalog, ReviewTeaser, Admissions
│   ├── programs/               # ProgramHub, ProgramCard, ProgramFilters, ProgramModal
│   ├── tutors/                 # Tutors, TutorsView, TutorCard, TutorProfileView, TutorUpdateForm, BecomeTutorView
│   ├── reviews/                # ReviewsView, ReviewCard, ReviewModal, LeaveReviewForm
│   ├── admissions/             # AdmissionsHub, AdmissionsFaq, TutorRequestForm
│   ├── about/                  # AboutView
│   ├── portal/                 # PortalHub
│   └── admin/                  # AdminShell, AdminGuard, AdminContext, EditorDrawer, Panels
├── hooks/                      # Shared client SWR data hooks (public-data-cache)
├── lib/
│   ├── store/                  # Modular Firestore stores + globalThis SWR cache with on-demand revalidatePath
│   ├── admin-auth.ts           # HttpOnly session cookies, ADMIN_EMAILS allowlist & Google token verification
│   ├── cloudinary.ts           # Signed image/video/PDF/CV uploads & raw download signing
│   └── programs.ts / tutors.ts / reviews.ts / announcements.ts / seo.ts / portal-routes.ts
└── public/
    └── assets/                 # brand/, hero/, placeholders/, docs/
```

---

## Environment Variables (`.env.local` / Vercel)

Never commit `.env.local` or service-account JSON files. Configure all variables below in `.env.local` locally and in **Vercel → Project Settings → Environment Variables** for production:

### Firebase Client (`NEXT_PUBLIC_*`)
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` *(optional)*
- `NEXT_PUBLIC_GOOGLE_REVIEW_URL` *(optional Google Business Profile review link)*

### Firebase Admin (Server-Only)
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY` *(wrap in double quotes with `\n` preserved)*

### Admin Allowlist (Server-Only)
- `ADMIN_EMAILS` *(comma-separated allowlist of authorized admin emails — works with both **Continue with Google** and Email/Password)*

### Cloudinary Signed Uploads (Server-Only)
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

### Optional Server Cache Controls
- `CATALOG_READ_CACHE_TTL_MS` *(default `60000` — 60s fresh window)*
- `CATALOG_READ_STALE_TTL_MS` *(default `300000` — 5 min stale-while-revalidate window)*
- `CATALOG_FALLBACK_MODE` *(default `bootstrap-only`)*

---

## Local Development & Verification

```bash
npm install
npm run dev
```

Run checks before deploying:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## License

All rights reserved — Scholarlink Online Tutors. Source code may be viewed for portfolio review only; redistribution or commercial reuse without written permission is prohibited.
