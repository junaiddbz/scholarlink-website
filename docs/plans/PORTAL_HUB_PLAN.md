# Scholarlink Unified Portal Hub & Cross-Page QoL Plan (`PORTAL_HUB_PLAN.md`)

> **Status:** Completed ✅  
> **Chosen Direction:** Option 1 — Dedicated `/portal` Hub Page + Clean `Portal` link in the Footer (keeping `Download Prospectus (PDF)` right beside it).

---

## 1. Objective & Design Principles

Replace the hidden 8px Admin dot in the footer with an explicit, tasteful **`Portal`** entry point that routes tutors and academy staff into a dedicated **`/portal`** gateway—giving clear access to both **Tutor Portal** (`/tutor-portal`) and **Admin Portal** (`/admin/login`), while keeping parent/student acquisition flows uncluttered across every page, viewport, and theme.

### Core Principles
- **Institutional, Not Cluttered:** `Portal` sits quietly in the footer utility bar alongside `Become a Tutor`, `Privacy`, and `Download Prospectus (PDF)`—clear to tutors and staff without distracting parents.
- **Bookmarkable & Shareable:** `https://scholarlinktutors.com/portal` becomes a single memorable URL you can share on WhatsApp with tutors and team members.
- **Zero Dead Ends:** Every portal page supports clean back-navigation, cross-portal switching (in case a tutor clicks Admin or vice versa), and gentle re-routing if a parent/student lands on `/portal` by mistake.
- **SEO & Privacy Hygiene:** `/portal`, `/tutor-portal`, and `/admin` stay strictly `noindex, nofollow` and excluded from `robots.ts` and `sitemap.ts`.
- **Full Mode Parity:** Designed and verified across **Desktop & Mobile** and **Light & Dark Mode**.

---

## 2. Architecture & User Flow

```mermaid
flowchart LR
  Footer["Footer Utility Bar\n(Become a Tutor · Privacy · Prospectus · Portal)"] --> Portal["/portal\nUnified Portal Hub"]
  MobileMenu["Mobile Menu Drawer\n(Optional subtle Portal link)"] -.-> Portal
  Portal --> Tutor["/tutor-portal\nTutor Portal (Google Sign-In)"]
  Portal --> AdminLogin["/admin/login\nAdmin Sign In"]
  Portal -. "Active Admin Session\n(/api/admin/me)" .-> AdminStudio["/admin\nResume Admin Studio"]
  Portal -. "Parent / Student\nHelper Strip" .-> Request["/request-tutor & /courses"]
  Tutor -. "← All Portals / Apply" .-> Portal
  AdminLogin -. "← All Portals / Switch" .-> Portal
```

---

## 3. Detailed Page-by-Page Changes & Quality-of-Life Improvements

### A. Footer — Clean `Portal` Link (`components/layout/footer.tsx`)
- **Keep:** `Become a Tutor`, `Privacy`, and `Download Prospectus (PDF)` intact in the bottom hairline bar.
- **Replace:** Swap the hidden 8px circle (`href="/admin/login"`) for a clean, legible **`Portal`** link (`href="/portal"`):
  - Matches the exact typographic weight of `Download Prospectus (PDF)` (`inline-flex items-center gap-1.5 font-medium text-slate-400 transition hover:text-accent`).
  - Paired with a subtle `KeyRound` or `ShieldCheck` icon (`h-3 w-3 text-accent/80`) so it feels intentional and refined.
- **Visual Order in Bottom Bar:**
  `Become a Tutor` · `Privacy` · `Download Prospectus (PDF)` · `Portal`

---

### B. New Dedicated `/portal` Hub Page (`app/portal/page.tsx` + `components/portal/portal-hub.tsx`)
- **Page Shell:** Uses standard `Header` + `Footer` (static/fast load — no `force-dynamic`), plus `metadata`:
  ```ts
  robots: { index: false, follow: false, nocache: true }
  ```
- **Compact Editorial Header:**
  - Kicker: `SCHOLARLINK ACCESS`
  - Heading: `Choose Your Portal`
  - Subtitle: *"Sign in to manage your Scholarlink tutor profile or access the academy admin studio."*
- **Two Balanced Portal Cards (2-column grid on `md+`, stacked on mobile):**
  1. **Tutor Portal Card (`/tutor-portal`)** — Clean elevated light/dark card:
     - Icon tile (`GraduationCap` / `UserCheck`) + badge: **`Google Sign-In`**
     - Summary: *"For registered Scholarlink tutors to update their photo, bio, qualifications, subjects, and availability for admin review."*
     - Primary CTA: **`Open Tutor Portal →`**
     - Secondary helper link: *"Not registered yet? Apply as a Tutor →"* (`/become-a-tutor`)
  2. **Admin Portal Card (`/admin/login` or `/admin`)** — Distinct Scholarlink Navy feature accent card (matching the brand contrast used on the Homepage):
     - Icon tile (`ShieldCheck`) + badge: **`Staff Access`**
     - **QoL — Smart Active-Session Detection:** Silently checks `/api/admin/me` on mount (same pattern as `/admin/login`). If the browser already holds a valid 3-hour admin session cookie:
       - Displays a subtle green **`Session Active`** indicator (showing signed-in admin email if present).
       - Upgrades CTA from **`Admin Sign In →`** (`/admin/login`) to **`Resume Admin Studio →`** (`/admin`), skipping an unnecessary login redirect.
     - Summary: *"For academy administrators to manage tutoring programs, courses, tutor applications, reviews, and live announcements."*
- **Parent / Student Safety-Net Strip (Below Cards):**
  - Subtle 1-row banner for visitors who clicked `Portal` expecting student login or class enrollment:
    *"Looking to book classes or explore programs? **Request a Tutor →** · **Browse Courses →**"*
- **Future-Ready:** Adding a 3rd card later (e.g., *Student / Parent Portal*) requires zero footer or navigation changes.

---

### C. Cross-Page Floating Widget Hygiene (`mobile-bar.tsx` & `desktop-whatsapp.tsx`)
During codebase inspection, we found two parent-focused floating widgets that should **not** appear on staff/tutor portal pages:
1. **`components/layout/mobile-bar.tsx`:**
   - Currently hidden on `/admissions`, `/request-tutor`, `/leave-review`, `/become-a-tutor`, and `/tutor-portal`.
   - **QoL Fix:** Add `pathname === "/portal"` to the exclusion list so the sticky "Book Free Demo / WhatsApp" bottom bar never floats over the Portal chooser on phones.
2. **`components/layout/desktop-whatsapp.tsx`:**
   - Currently hidden only on `/admin*` (so the parent sales pill *"WhatsApp Us — I would like to request a tutor and schedule a free demo class"* currently appears on `/tutor-portal` and would appear on `/portal`).
   - **QoL Fix:** Hide `DesktopWhatsApp` on `/portal` and `/tutor-portal` as well (tutors already have a dedicated tutor-to-admin WhatsApp support button inside `/tutor-portal` when needed).

---

### D. Cross-Portal Navigation & Mistake Recovery (`admin/login` & `tutor-portal`)
1. **Admin Sign In (`app/admin/login/page.tsx`):**
   - Keep `AdminTopbar` (`Back to Site` → `/`) clean as-is.
   - Add a crisp, understated 2-link utility strip right beneath the Sign In form:
     `← All Portals` (`/portal`) · `Tutor Portal →` (`/tutor-portal`)
   - Helps any tutor who accidentally opens Admin Sign In jump straight to the Tutor Portal in 1 click.
2. **Tutor Portal (`components/tutors/tutor-update-form.tsx`):**
   - Add a compact **`← All Portals`** breadcrumb link (`/portal`) at the top of the Tutor Portal card (visible on sign-in and unregistered states).
   - **Bug / QoL Fix spotted on line 456:** Currently the signed-out screen says *"Not a Scholarlink tutor yet? Meet our tutors"* (`/tutors`). Update that link to **`Apply to teach with us`** (`/become-a-tutor`) so prospective tutors go straight to the application form, and add a small `Admin Portal` fallback link beside `← All Portals` or via `/portal`.
3. **Mobile Menu Drawer (`components/layout/header.tsx`) — Optional QoL:**
   - On mobile, pages like `/` and `/courses` are tall, so reaching the footer requires scrolling all the way down.
   - Optionally add a quiet, single-line **`Tutor & Admin Portal →`** link at the very bottom of the mobile hamburger drawer (muted `text-xs text-slate-500`, visually subordinate to `Request a Tutor`) so tutors and admins on phones can reach `/portal` in 2 taps from anywhere.

---

### E. SEO, Crawling & Route Hygiene (`app/robots.ts`, `app/sitemap.ts`)
- **`app/robots.ts`:** Add `"/portal"` to `disallow` (`["/admin", "/admin/", "/api/", "/tutor-portal", "/portal"]`).
- **`app/sitemap.ts`:** Confirm `/portal` remains excluded (already clean).
- **Existing links audit:** Keep direct `/tutor-portal` links on `/tutors` ("Tutor Portal" button in recruitment band), `/become-a-tutor` ("Go to Tutor Portal" for already-registered tutors), and Admin's invite copy button intact—those are context-specific and already optimal.

---

## 4. Implementation File Checklist

| # | File | Change |
|---|---|---|
| 1 | `app/portal/page.tsx` *(new)* | Static/lightweight `/portal` page with `noindex, nofollow` metadata, `Header`, `PortalHub`, and `Footer`. |
| 2 | `components/portal/portal-hub.tsx` *(new)* | Responsive 2-card Portal Hub (Tutor Portal + Navy Admin Portal with live `/api/admin/me` session check + parent redirect strip) for Light & Dark modes. |
| 3 | `components/layout/footer.tsx` | Keep `Download Prospectus (PDF)`; replace stealth dot with clean `Portal` link to `/portal`. |
| 4 | `components/layout/mobile-bar.tsx` | Exclude `/portal` from rendering the floating mobile demo bar. |
| 5 | `components/layout/desktop-whatsapp.tsx` | Exclude `/portal` and `/tutor-portal` from rendering the parent sales WhatsApp pill. |
| 6 | `app/admin/login/page.tsx` | Add clean `← All Portals` & `Tutor Portal →` utility links below the Sign In form. |
| 7 | `components/tutors/tutor-update-form.tsx` | Add `← All Portals` breadcrumb and fix *"Not a Scholarlink tutor yet?"* link to point to `/become-a-tutor`. |
| 8 | `components/layout/header.tsx` *(optional)* | Add subtle muted `Portal` link at the bottom of the mobile drawer for quick 2-tap mobile access. |
| 9 | `app/robots.ts` | Add `"/portal"` to `disallow`. |

---

## 5. Verification Plan

1. **Static Checks:** `npx tsc --noEmit` (`0` errors) and `npm run lint` (`✔ No ESLint warnings or errors`).
2. **Route & Header Checks:** Verify `HTTP 200` on `/`, `/portal`, `/tutor-portal`, `/admin/login`, and confirm `/robots.txt` includes `Disallow: /portal`.
3. **UX & Mode Checks (Desktop + Mobile, Light + Dark):**
   - Footer bottom bar alignment & wrapping on mobile (`390px`) and desktop (`1280px+`).
   - `/portal` card symmetry, dark/light contrast, active admin session detection (`Resume Admin Studio` vs `Admin Sign In`).
   - Confirm `MobileBar` and `DesktopWhatsApp` stay hidden on `/portal` and `/tutor-portal`.
   - Confirm clean cross-links between `/portal` ↔ `/tutor-portal` ↔ `/admin/login` ↔ `/become-a-tutor`.
