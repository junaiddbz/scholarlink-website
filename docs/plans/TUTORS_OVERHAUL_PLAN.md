# Scholarlink Tutors Section, Page Search & Modal Overhaul Plan (`TUTORS_OVERHAUL_PLAN.md`)

> **Status:** Completed ✅ (H1 + F1 + C1 + M1 + E1)  
> **Design Goal:** Bring the Homepage Tutors band, `/tutors` directory page, and `TutorModal` into **100% visual, contrast, and UX parity** with our newly overhauled `ProgramCatalog`, `ProgramHub`, and `ProgramModal` across **Desktop & Mobile** and **Light & Dark Mode**.

---

## 1. Current Pain Points Identified in Codebase Audit

1. **Experience Clutter on Outer Cards:** All 3 card templates (`tutors.tsx` + Lead/Subject bands in `tutors-view.tsx`) display `· X+ yrs exp` next to the degree, crowding the subtitle line.
2. **3× Duplicated Card Markup:** Homepage, Lead Tutors, and Subject Tutors each copy-paste ~85 lines of nearly identical card JSX instead of sharing one `<TutorCard />` component.
3. **No Search or Filtering on `/tutors`:** Unlike `/courses` and `/academic-tutoring` (which have a sleek search bar right inside `PageBanner`), parents cannot search tutors by name, subject, degree, or language.
4. **Outdated `TutorModal` Aesthetics & UX:**
   - Giant centered floating avatar eats ~140px of vertical height on mobile.
   - Flat `surface-soft` boxes lack Light Mode contrast and icon anchors (unlike `ProgramModal`'s `#ffffff` cards on `#f4f7fb` canvas).
   - No **Share Profile** button, no **Prev / Next Tutor** navigation, and no **Pinned Bottom Action Footer** (`Request This Tutor` + `WhatsApp Inquiry`).
   - Shows an awkward blue *"Contact Note: Direct contact details are managed by admin..."* fallback box.
   - Doesn't surface the **Programs this tutor teaches** (`program.tutorIds`) or **Verified Reviews** mentioning this tutor (`review.teacherId` / `review.teacherName`)—even though both datasets are already live in Firestore!

---

## 2. Pillar-by-Pillar Design Plan & Options

### Pillar A — Shared `<TutorCard />` & Homepage Tutors Section (`components/tutors/tutor-card.tsx` + `tutors.tsx`)

#### Card Content Anatomy (Both Homepage & `/tutors`)
- **Top Identity Row:** Circular avatar (`ring-2`) + **Full Name** + **Title / Role** (gold eyebrow).
- **Qualification Line:** `GraduationCap` icon + **Degree ONLY** *(experience removed completely from outer cards)*.
- **Expertise / Subject Pills:** Up to **3 tags + `+N` overflow badge** on desktop (`2 + +N` on compact mobile rows).

#### Homepage Card Footer Options
- **Option H1 *(Recommended)* — Clean Single `View Profile →` Button:**
  - Keeps the homepage calm and scannable; tapping anywhere on the card or `View Profile →` opens the redesigned `TutorModal` (where `Request This Tutor` and `WhatsApp` live).
- **Option H2 — Dual Buttons (`View Profile` + `Request Tutor ↗`):**
  - Mirrors `ProgramCard`'s 2-button footer right on the homepage.

---

### Pillar B — `/tutors` Page Search, Filtering & Cards (`components/tutors/tutors-view.tsx`)

#### Search Bar Inside `PageBanner` (Exact Parity With `/courses` & `/academic-tutoring`)
- Sleek translucent dark-glass search bar directly inside the `/tutors` `PageBanner`:
  - Placeholder: *"Search tutors by name, subject, degree, or language (e.g. Maths, IELTS, Quran, Physics)..."*
  - Instant `X` clear button + live counts bar below: **`{total} Tutors · {leads} Lead Tutors · {specialists} Subject Specialists`**.
- Matches across **Name, Title/Role, Degree, Expertise tags, Languages, and Assigned Programs**.

#### Filter Strip Options (Below Banner)
- **Option F1 *(Recommended)* — Search Bar + Clean Compact Filter Bar:**
  - Slim horizontal filter bar: **`All ({total})`** · **`Lead Tutors ({n})`** · **`Subject Tutors ({n})`** + live result count + `Reset` button when active.
  - When unfiltered (`All` + empty search), renders the two clean editorial sections (**Lead Tutors** + **Subject Tutors**). When searching or filtering, renders an instant responsive results grid with zero empty sections.
- **Option F2 — Search Bar Only (No Extra Filter Bar):**
  - Keeps the page maximally minimal: Lead & Subject sections normally, switching automatically to a unified results grid whenever the user types in the search box.

#### `/tutors` Page Card Footer Options
- **Option C1 *(Recommended)* — Dual Pill Actions (`View Profile` + `Request Tutor ↗`):**
  - Matches `ProgramCard` on `/academic-tutoring` and `/courses` (`View Details` + `Find Tutor ↗`), letting parents request a specific tutor in 1 tap (pre-filling `/request-tutor?tutorId=...&tutorName=...`).
- **Option C2 — Single `View Profile →` Button:**
  - Keeps cards lighter and funnels all tutor requests through the modal.

---

### Pillar C — Complete `TutorModal` Redesign (`components/tutors/tutor-modal.tsx`)

Matches `ProgramModal`'s exact **3-Zone Architectural Frame** across **Desktop, Mobile, Light Mode (`#ffffff` header/footer + `#f4f7fb` body + `#ffffff` elevated tiles), and Dark Mode (`#0d0d10` + `#16161c` tiles)**:

```mermaid
flowchart TB
  Z1["Zone 1: Sticky Header (#fff / #0d0d10)\nMobile Drag Handle · Avatar + Badge (Lead/Subject) + Name + Role · Share + Close"]
  Z2["Zone 2: Scrollable Body (#f4f7fb / #0d0d10)\nBio → Adaptive 2-Col Specs (odd last spans 2) → Expertise Pills → Programs Taught → Swipeable Verified Reviews"]
  Z3["Zone 3: Pinned Action Footer (#fff / #09090b)\n[ Request This Tutor → ]  [ WhatsApp Inquiry ]\n< Prev Tutor   ·   1 of N   ·   Next Tutor >"]
  Z1 --> Z2 --> Z3
```

#### Zone-by-Zone Breakdown
1. **Zone 1 — Sticky Header:**
   - Mobile drag handle (`sm:hidden`).
   - **Compact Avatar (`h-12 w-12 sm:h-14 sm:w-14`)** beside the `Lead Tutor` / `Subject Tutor` pill, **Name**, and **Title / Role** (saves ~140px of wasted vertical space!).
   - Right actions: **`Share`** button (copies `/tutors?tutor=<id>` with `Copied ✓` feedback) + **`Close (X)`**.
2. **Zone 2 — Scrollable Body:**
   - **Bio:** Crisp left-aligned paragraph (`text-slate-800 dark:text-slate-300`), omitted cleanly if empty.
   - **Tutor Specs (Smart Adaptive 2-Col Grid — Odd Last Tile Spans Full Width):**
     - Only shows specs that have real values (no placeholder bloat):
       - **Qualification** (`GraduationCap`)
       - **Experience** (`Award` — *optional: kept inside modal if populated, OR hidden everywhere if you prefer*)
       - **Languages** (`Globe`)
       - **Availability** (`Clock3`)
   - **Subjects & Expertise:** Clean neutral/slate pills (cohesive with `ProgramModal`).
   - **Programs Taught by This Tutor *(Two-Way Graph!)*:**
     - Live chips for every active program where `program.tutorIds` includes this tutor—clicking jumps straight to `/academic-tutoring?program=...` or `/courses?course=...`.
   - **Verified Reviews for This Tutor *(Cohesive Swipeable Strip)*:**
     - Matches published reviews by `teacherId` or `teacherName`, using the **exact same sleek swipeable review strip** as `ProgramModal` (`★ 5.0` pill + `All reviews →` + swipeable cards deep-linking to `/reviews?review=<id>` + zero-jitter dots/arrows).
   - **Clean Contact Handling:**
     - Removes the awkward blue *"Contact Note"* box completely! Only shows direct Phone/Email chips if explicitly configured on that tutor; otherwise parents use the pinned **`Request This Tutor`** & **`WhatsApp Inquiry`** buttons below.
3. **Zone 3 — Pinned Bottom Action Footer:**
   - **Primary Gold CTA:** `Request This Tutor →` → routes to `/request-tutor?source=tutor-modal&tutorId=<id>&tutorName=<name>` (and updates `TutorRequestForm` to gracefully pre-fill `"Preferred Tutor: <name>"` in the inquiry context!).
   - **Secondary Emerald CTA:** `WhatsApp Inquiry` → opens WhatsApp pre-filled with `"Hello Scholarlink, I would like to book a free demo class with <Tutor Name>."`
   - **Stepper Bar:** `< Prev Tutor` · `1 of N` · `Next Tutor >` (with `ArrowLeft` / `ArrowRight` / `Escape` keyboard support).

#### Modal Scope Options
- **Option M1 *(Recommended)* — Full Connected Profile Modal:** All sections above (Compact Header + Share + Bio + Adaptive Specs + Expertise + **Programs Taught** + **Swipeable Tutor Reviews** + Pinned Footer & Stepper).
- **Option M2 — Streamlined Profile Modal:** Same sleek 3-zone Light/Dark modal + Pinned Footer + Stepper, without the Programs Taught & Reviews sections.

#### Experience Field Inside Modal?
- **Option E1 *(Recommended)* — Hide on Cards, Show Inside Modal Only (When Set):** Keeps cards clean (`Name`, `Title`, `Degree` only) while letting parents who click `View Profile` see teaching experience if the tutor entered it.
- **Option E2 — Hide Experience Everywhere (Cards & Modal):** Completely omit experience from public cards and modal.

---

## 3. Implementation File Checklist (Once Approved)

| # | File | Change |
|---|---|---|
| 1 | `components/tutors/tutor-card.tsx` *(new)* | Reusable `<TutorCard />` shared by Homepage & `/tutors` (Name, Title, Degree only — no experience; crisp Light/Dark contrast). |
| 2 | `components/tutors/tutor-modal.tsx` | Full 3-zone redesign matching `ProgramModal` (Light/Dark parity, compact header + Share, adaptive 2-col specs, Programs Taught, swipeable Tutor Reviews, pinned Request/WhatsApp footer, Prev/Next stepper). |
| 3 | `components/tutors/tutors-view.tsx` | Add `PageBanner` search bar + live counts + optional filter bar, replace duplicated Lead/Subject card JSX with `<TutorCard />`, pass `programs` & `reviews` + `onPrev`/`onNext` to `TutorModal`. |
| 4 | `components/tutors/tutors.tsx` | Replace homepage tutor card JSX with `<TutorCard />` and pass `programs` & `reviews` + `onPrev`/`onNext` to `TutorModal`. |
| 5 | `app/(site)/tutors/page.tsx` | Pass server-fetched `initialPrograms` and `initialReviews` (in parallel with `tutors`) so `TutorModal` has instant zero-fetch Programs Taught & Tutor Reviews. |
| 6 | `components/admissions/tutor-request-form.tsx` + `lib/tutor-request.ts` | Support `?tutorName=` query param so clicking **Request This Tutor** pre-fills the preferred tutor seamlessly! |

---

## 4. Quick Decision Summary (Pick Your Combo!)

| Area | Recommended Default | Alternative |
|---|---|---|
| **Homepage Card Footer** | **H1:** Single `View Profile →` | **H2:** `View Profile` + `Request Tutor ↗` |
| **`/tutors` Filter Strip** | **F1:** Search bar + `All / Lead / Subject` bar | **F2:** Search bar only |
| **`/tutors` Card Footer** | **C1:** `View Profile` + `Request Tutor ↗` | **C2:** Single `View Profile →` |
| **Modal Scope** | **M1:** Full Connected (Programs + Reviews) | **M2:** Streamlined (Bio + Specs + Expertise) |
| **Experience Display** | **E1:** Hidden on cards, shown in modal if set | **E2:** Hidden on both cards and modal |
