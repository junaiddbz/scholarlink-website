# Scholarlink Tutor Ecosystem & Rebrand Plan (`TUTOR_ECOSYSTEM_PLAN.md`)

> **Goal:** Unify Scholarlink's terminology across the website and codebase, replace open-link edits with **Google-verified tutor self-service** bound to admin-approved emails, and launch a **"Become a Tutor"** outreach & hiring pipeline with 1-tap onboarding inside Admin Studio.
>
> **Cost:** \$0/month additional infrastructure (reuses existing Firebase Auth Google Sign-In, Firestore, Cloudinary Free Tier, and Next.js API routes).

---

## 1. Naming Audit: Should We Replace "Faculty"?

### The Problem Today
Right now, the site uses **three different words** for the same people:
- Brand & CTAs: **Scholarlink Online Tutors**, **Request a Tutor**, **Become a Tutor**
- Navigation & Headings: **Faculty**, **Academy Heads**, **General Faculty**
- URL Slug: **`/experts`**

**"Faculty"** sounds institutional—like a university department or brick-and-mortar school—rather than warm, 1-on-1 personal online mentorship. Parents in the GCC, UK, Canada, and Pakistan overwhelmingly search Google for **"online tutors"** (not *"online tutoring faculty"*).

### Options Compared
| Option | Nav Label | URL | Sub-Groups | Verdict |
|---|---|---|---|---|
| **`Tutors` (Recommended)** | `Tutors` | `/tutors` | `Lead Tutors` & `Subject Tutors` | Best brand alignment (*Scholarlink Online Tutors*, *Request a Tutor*, *Become a Tutor*) + strongest SEO match for parent searches. |
| `Mentors` | `Mentors` | `/mentors` | `Lead Mentors` & `Subject Mentors` | Modern & matches hero *"Personal Mentorship"*, slightly less direct for exam-focused parents searching "tutors". |
| Keep `Faculty` | `Faculty` | `/faculty` | `Academy Heads` & `General Faculty` | Fits an institutional academy identity, but feels stiffer for personal 1-on-1 tutoring. |

> **Recommended Choice:** Standardize on **`Tutors`** (`Meet Our Tutors`, `/tutors`, `Lead Tutors`, `Subject Tutors`, `Tutor Portal`, `Become a Tutor`).

### Safe Data & SEO Migration Rules
1. **Zero Data Loss in Firestore:** Keep the underlying Firestore collection name (`faculty`) intact internally inside `lib/catalog-store.ts` (so zero live documents are lost or orphaned), while renaming all public routes, UI copy, TypeScript types, components, and API endpoints to `Tutors`.
2. **Zero Broken Links:** Add permanent `301` redirects in `next.config.ts`:
   - `/experts` → `/tutors`
   - `/faculty-update` → `/tutor-portal`
   - `/admin/faculty` → `/admin/tutors`

---

## 2. Implementation Roadmap (4 Doable Chunks)

### Chunk T1 — Site-Wide & Codebase Rename (`Faculty` / `/experts` → `Tutors` / `/tutors`) ✅
- [x] **Types, Hooks & Store:**
  - Create/rename `lib/tutors.ts` (clean `TutorMember`, `TutorSubmission`, `TutorApplication`, `Lead Tutors` / `Subject Tutors` helpers) and `hooks/use-tutors-data.ts`.
  - Update `lib/catalog-store.ts` to expose clean tutor-named helpers while reading/writing the existing Firestore collection safely.
  - Update `lib/cloudinary.ts` folder naming (`scholarlink/tutors` with backward compatibility for existing `scholarlink/faculty` URLs).
- [x] **Public Pages & Components:**
  - Replace `app/experts/page.tsx` with `app/tutors/page.tsx` and add `301` redirect in `next.config.ts`.
  - Rename `components/faculty.tsx` → `components/tutors.tsx`, `components/experts-view.tsx` → `components/tutors-view.tsx`, `components/faculty-modal.tsx` → `components/tutor-modal.tsx`.
  - Update all visible copy, breadcrumbs, headings, and links in `components/header.tsx`, `components/footer.tsx`, `app/page.tsx`, `components/leave-review-form.tsx`, `app/sitemap.ts`, and `lib/announcements.ts`.
- [x] **Admin Routes & Navigation:**
  - Rename `/admin/faculty` → `/admin/tutors` (with redirect), update `AdminShell`, `AdminContext`, `app/admin/page.tsx`, and `app/admin/reviews/page.tsx`.
  - Add `/api/tutors`, `/api/admin/tutors`, `/api/admin/tutor-submissions` (cleanly replacing old routes).
- [x] **Verification:** `npx tsc --noEmit`, `npm run lint`, zero broken imports, `301` redirect check on `/experts`, live HTTP `200` on `/`, `/tutors`, `/admin/tutors`.

---

### Chunk T2 — Google-Verified Tutor Portal (`/tutor-portal`) & `accountEmail` Binding ✅
- [x] **Schema & Privacy:**
  - Add two admin-managed fields to every tutor profile:
    - `accountEmail: string | null` — private Google account email authorized to log in and edit *only* this tutor's profile (**stripped** from all public `/api/tutors` responses!).
    - `autoApproveEdits?: boolean` — optional admin-only toggle (default `false` = all edits require admin approval; can be toggled `true` for trusted Lead Tutors).
  - Add `verifyTutorToken(request)` helper in `lib/admin-auth.ts` (reuses Firebase Admin ID token verification, requires Google Sign-In, matches verified email against `accountEmail` in Firestore).
- [x] **Tutor Portal UI (`/tutor-portal`):**
  - Replace the open-dropdown general link with a clean **Sign in with Google** gate (reusing Firebase Client Google Auth already active on `scholarlink-a7574`).
  - **When matched to an active tutor:**
    - Locks the editor to **only that tutor's profile** (pre-filled automatically—zero risk of editing colleagues!).
    - Allows updating Name, Role, Qualification, Years of Experience, Bio, Expertise tags, Languages, Teaching Mode, Availability, and uploading a new headshot directly via Cloudinary (`POST /api/tutor-portal/sign-upload` protected by verified tutor token).
    - Shows current approval status banner (e.g., *"You have a pending profile update waiting for Admin review"*).
  - **When NOT matched to an active tutor:**
    - Shows a clear message (*"This Google account isn't linked to an active Scholarlink tutor profile yet"*) + 1-tap button to **`/become-a-tutor`**.
- [x] **Admin Controls in `/admin/tutors`:**
  - Add **"Registered Login Email (Google)"** and **"Auto-Approve Profile Edits"** toggle inside the Tutor Editor Drawer.
  - Keep the **Pending Updates** queue with **Before → After diffs**, 1-tap `Approve & Apply`, `Edit & Approve`, and `Reject`.
  - Replace the old rotating secret link bar with a clean 1-tap **"Copy Tutor Portal Link"** (`https://scholarlinktutors.com/tutor-portal`)—safe to share publicly because only admin-approved Google emails can submit!
- [x] **Verification:** Unauthenticated `/api/tutor-portal/*` returns `401`; non-registered Google account returns `403`; public `/api/tutors` never leaks `accountEmail`; `npx tsc --noEmit` & `npm run lint` clean.

---

### Chunk T3 — "Become a Tutor" Outreach Page (`/become-a-tutor`) ✅
- [x] **Firestore Collection & Types:**
  - Add `tutor_applications` collection in Firestore (`id`, `status: "new" | "shortlisted" | "interviewed" | "hired" | "rejected"`, `applicantUid`, `googleEmail`, `fullName`, `whatsapp`, `cityCountry`, `timezone`, `gender`, `degree`, `experienceYears`, `subjects[]`, `curricula[]`, `languages[]`, `availability`, `bio`, `demoVideoUrl`, `resumeUrl`, `resumePublicId`, `referredBy`, `adminNotes`, `submittedAt`, `reviewedAt`, `reviewedBy`).
  - Add `app_settings/hiring_status` document for admin-editable **"Currently Hiring"** subjects banner (e.g., `O/A Level Chemistry`, `IB Math`, `Female Tajweed Tutors`).
- [x] **SEO & Outreach Page (`/become-a-tutor`):**
  - Public, indexable SEO page targeting *"online tutoring jobs"*, *"teach IGCSE/O-A Levels online"*, *"online Quran teacher jobs"*.
  - Added to `app/sitemap.ts`.
  - Cleanly linked from:
    - Bottom banner on `/tutors` (*"Passionate Educator? Join Scholarlink's Tutors →"*)
    - Footer & `/about` (keeping the top navbar 100% focused on parents & students).
  - **Page Sections:**
    1. Hero + Value Props (global GCC/UK/Canada students, flexible remote schedule, steady matching, academic support).
    2. Live **"Priority Subjects We're Hiring For"** pill strip (driven by Firestore).
    3. **Google Sign-In Application Form:**
       - Sign in with Google verifies their Gmail automatically (cuts spam & readies their `accountEmail` for 1-click onboarding).
       - Captures credentials, subjects/curricula chips, availability, teaching pitch, optional **1–2 min unlisted YouTube/Drive demo clip**, optional **CV/Resume link or PDF**, and optional **"Referred by Tutor"** field.
- [x] **APIs:**
  - `GET /api/tutor-applications/config` (public hiring banner subjects).
  - `POST /api/tutor-applications` (Google-auth required, duplicate-application guard, strict validation).
- [x] **Verification:** Live HTTP `200` on `/become-a-tutor`, unauthenticated `POST /api/tutor-applications` returns `401`, mobile layout & dark/light mode check, `npx tsc --noEmit` & `npm run lint` clean.

---

### Chunk T4 — Admin Hiring Pipeline & 1-Tap Onboarding (`/admin/tutors`) ✅
- [x] **Applications Queue Tab in `/admin/tutors`:**
  - New **"Applications (N)"** filter pill (amber alert badge when new applications arrive) + live Dashboard & mobile top-strip counters.
  - Status pipeline pills on each card: `New` → `Shortlisted` → `Interviewed` → `Hired` / `Rejected`, plus internal Admin Notes field.
- [x] **1-Tap WhatsApp Outreach Templates:**
  - **Invite to Demo Interview** (pre-filled WhatsApp message to applicant's number).
  - **Send Welcome & Portal Link** (after hiring, opens WhatsApp pre-filled with `/tutor-portal`).
- [x] **1-Tap `Approve & Onboard as Tutor`:**
  - Automatically creates their live `TutorMember` profile (`group: "subject-tutor"`, pre-filled from their application), binds their verified Google email as `accountEmail`, marks the application `Hired`, and refreshes all counts!
  - Option to onboard as **Archived/Draft** first until they upload their final headshot via `/tutor-portal`.
- [x] **Priority Hiring Banner Editor:**
  - Quick toggle inside `/admin/tutors` to turn the **"Currently Hiring"** strip ON/OFF and edit priority subjects shown on `/become-a-tutor`.
- [x] **Final Production Verification:**
  - Full `npx tsc --noEmit`, `npm run lint`, `npm run build` check across all routes, zero `Sparkles` icons, zero Tailwind v3 opacity issues.

---

## 3. Lifecycle Summary

```text
Prospective Teacher visits /become-a-tutor → Signs in with Google → Submits Application
        ↓
Admin reviews in /admin/tutors → "Applications" tab → 1-tap WhatsApp Demo Interview
        ↓
Admin taps "Approve & Onboard as Tutor" → Live profile created + Google email bound
        ↓
Tutor signs in with Google at /tutor-portal → Edits ONLY their own profile
        ↓
Update lands in Admin "Pending Updates" (Before → After diff) → 1-tap Approve & Publish
```
