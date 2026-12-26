# Scholarlink Positioning & Catalog Architecture Proposal
> **From "Courses" → "Programs" (Unifying Live 1-on-1 Tutoring & Structured Skill Courses)**
> **Status:** Completed (`P1`–`P5` ✅ — Tier 3 Live).

---

## 1. The Core Problem (Visualized)

Right now, Scholarlink puts **two fundamentally different services** under one label (`Courses`). That creates quiet friction for both types of visitors:

```mermaid
flowchart LR
    V1["Parent Visitor\n(Child in Grade 4-12 / O-A Levels / Quran)"] --> Q1{"Sees 'Courses'"}
    Q1 --> F1["Expects fixed-length video/syllabus course\nActually wants ongoing 1-on-1 tutoring\nmatched to school & exam board"]

    V2["Skill / Exam Visitor\n(IELTS / Python / Video Editing / Design)"] --> Q2{"Sees 'Courses'"}
    Q2 --> F2["Matches naturally!\nWants duration, skill level,\nprojects & syllabus PDF"]

    F1 --> C["Single Label 'Courses'\nfeels awkward for Maths, Physics & Hifz"]
    F2 --> C
```

> [!IMPORTANT]
> **Why this matters for conversion:** A parent searching for *O-Level Maths* or *Nazra Quran* thinks in terms of **ongoing 1-on-1 tutoring, curriculum alignment, and weekly schedule**—not `"8-week course"` or `"Beginner / Advanced"`. Conversely, an *IELTS* or *Python* learner wants **clear duration, milestones, and a full syllabus PDF**.

---

## 2. Choosing the Right Umbrella Word

| Candidate | Fit for Tutoring | Fit for Skill/Exam Courses | Navbar Crispness | Verdict |
|---|---|---|---|---|
| **`Programs`** | Excellent (*Academic & Quran Programs*) | Excellent (*IELTS & Coding Programs*) | 1 clean word (`Programs`) | **Best Umbrella** — premium, academy-grade |
| **`Classes`** | Strong (*Online Classes*) | Good (*Skill Classes*) | 1 word (`Classes`) | Warm & casual, less institutional |
| **`Subjects`** | Strong (*Maths, Physics, Quran*) | Weak (*Digital Marketing* isn't a "subject") | 1 word (`Subjects`) | Too narrow for tech/media |
| **`Tutoring & Courses`** | Exact | Exact | Too long for 1 nav link | Best as a **subtitle**, not a nav tab |
| **`Services`** | Weak (sounds B2B/agency) | Weak | 1 word | Avoid |

**Naming Formula:**
- **Navbar & Page Title:** **`Programs`**
- **Positioning Subtitle (Homepage & Banner):** *"Live 1-on-1 Tutoring & Structured Courses"*

---

## 3. Three Architectural Options (Interactive Visual Mocks)

Flip through the slides below to compare **Option A**, **Option B (Recommended)**, and **Option C** side by side.

````carousel
### Option A — Clean Umbrella Rename (`Courses` → `Programs`)
**Concept:** Keep the exact single catalog & layout you already built—just fix the terminology everywhere so Maths, Quran, and Coding sit comfortably under **Programs**.

```text
DESKTOP HEADER
┌────────────────────────────────────────────────────────────────────────────┐
│  [Logo] SCHOLARLINK   Home  PROGRAMS  Tutors  Reviews  Admissions  About  │
│                                     [● Free Demo]  [☾]  [Request a Tutor] │
└────────────────────────────────────────────────────────────────────────────┘

DESKTOP /programs PAGE
┌────────────────────────────────────────────────────────────────────────────┐
│  COMPLETE CATALOG                                                          │
│  Programs For Every Learner                                                │
│  Live 1-on-1 tutoring & structured skill courses tailored to your goals.   │
│  [ 🔍 Search Maths, IELTS, Quran, Python...                           ]    │
├────────────────────────────────────────────────────────────────────────────┤
│  (All Programs 27) (● Academic 6) (● Language 7) (● Quran 4) (● Tech 7)... │
│  LEVEL: [All] [Beginner] [Intermediate] [Advanced]      Showing 27 programs│
├────────────────────────────────────────────────────────────────────────────┤
│  ┌───────────────────┐  ┌───────────────────┐  ┌───────────────────┐       │
│  │ [Icon]  All Levels│  │ [Icon]  All Levels│  │ [Icon]    Beginner│       │
│  │ Mathematics       │  │ Nazra Quran       │  │ Python & Java     │       │
│  │ Ongoing · 1-on-1  │  │ Flexible · 1-on-1 │  │ 10-14 wks · Group │       │
│  │ [Details] [Demo ↗]│  │ [Details] [Demo ↗]│  │ [Details] [Demo ↗]│       │
│  └───────────────────┘  └───────────────────┘  └───────────────────┘       │
└────────────────────────────────────────────────────────────────────────────┘
```
- **Pros:** Fastest (~30 min), zero database changes, zero risk.
- **Limitation:** Maths Tutoring and Python still share identical card labels (`Level` + `Duration`).

<!-- slide -->
### Option B — One `Programs` Hub With Two Clear Pillars ⭐ (Recommended)
**Concept:** Keep **one** clean `Programs` nav link, but explicitly separate **1-on-1 Tutoring** from **Skill & Exam Courses** via a top pillar switcher + tailored card/modal metadata!

```text
DESKTOP /programs PAGE (TWO PILLARS INSIDE ONE UNIFIED HUB)
┌────────────────────────────────────────────────────────────────────────────┐
│  LEARNING PROGRAMS                                                         │
│  1-on-1 Tutoring & Structured Courses                                      │
│  Ongoing academic & Quran tutoring, plus goal-driven skill & exam courses. │
│  [ 🔍 Search subjects, exam boards, or courses...                     ]    │
├────────────────────────────────────────────────────────────────────────────┤
│  PILLAR SWITCHER (Top Segmented Control)                                   │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  [  All Programs (27)  ]  [ 🎓 1-on-1 Tutoring (15) ]  [ 💻 Courses (12) ] │
│  └─────────────────────────────────────────────────────────────────────┘   │
│  TRACKS: (● Academic 6) (● Quran 4) (● Languages 5) | (● IELTS 2) (● Tech 7)│
├────────────────────────────────────────────────────────────────────────────┤
│  SECTION 1: 1-ON-1 TUTORING  · Ongoing curriculum & exam-board support     │
│  ┌───────────────────────┐  ┌───────────────────────┐                      │
│  │ [📘]  Grades 4–12     │  │ [📖]  Kids & Adults   │                      │
│  │ Mathematics Tutoring  │  │ Nazra Quran           │                      │
│  │ IGCSE · O/A Level · IB│  │ Tajweed · Daily Pace  │  <-- Tailored specs! │
│  │ [Details] [Find Tutor]│  │ [Details] [Find Tutor]│                      │
│  └───────────────────────┘  └───────────────────────┘                      │
│                                                                            │
│  SECTION 2: STRUCTURED COURSES  · Fixed milestones, projects & syllabus    │
│  ┌───────────────────────┐  ┌───────────────────────┐                      │
│  │ [🌐]  Int – Advanced  │  │ [</>]  Beg – Interm   │                      │
│  │ IELTS Preparation     │  │ Python & Java Coding  │                      │
│  │ 8–10 wks · [PDF Plan] │  │ 10–14 wks · Projects  │  <-- Course specs!   │
│  │ [Details] [Book Demo] │  │ [Details] [Book Demo] │                      │
│  └───────────────────────┘  └───────────────────────┘                      │
└────────────────────────────────────────────────────────────────────────────┘

MOBILE VIEW (390px — CLEAN, ZERO PILL OVERLOAD!)
┌──────────────────────────────┐
│  [ All ] [ Tutoring ] [Courses]  <-- 1 crisp 3-way segmented bar (38px)
│  [ ● All Tracks (27) ▾ ] [ Filter ▾ ]  <-- Your compact dual-dropdown row!
│  Showing 27 programs         │
├──────────────────────────────┤
│  ┌────────────────────────┐  │
│  │ [📘] Mathematics  O/A  │  │  <-- Full first card visible above the fold!
│  │ IGCSE · IB · 1-on-1    │  │
│  │ [View Details] [Demo ↗]│  │
│  └────────────────────────┘  │
└──────────────────────────────┘
```
- **Pros:** Keeps navbar minimal, speaks the **exact language** of both parents and skill learners, lets one parent easily browse *both* Maths Tutoring and Coding for their child in one place, and scales effortlessly from Admin!

<!-- slide -->
### Option C — Full Split Into Two Separate Pages (`/tutoring` + `/courses`)
**Concept:** Treat **Tutoring** and **Courses** as two separate top-level products in the navbar with completely independent landing pages and filters.

```text
DESKTOP HEADER (7 LINKS — MORE CROWDED ON LAPTOP/TABLET)
┌────────────────────────────────────────────────────────────────────────────┐
│  [Logo] SCHOLARLINK   Home  TUTORING  COURSES  Tutors  Reviews  Admissions │
│                                        [● Free Demo]  [☾]  [Request Tutor] │
└────────────────────────────────────────────────────────────────────────────┘

PAGE 1: /tutoring                              PAGE 2: /courses
┌────────────────────────────────┐             ┌────────────────────────────────┐
│  1-ON-1 ONLINE TUTORING        │             │  SKILL & EXAM COURSES          │
│  Personal Tutors for School,   │             │  Goal-Driven Courses With      │
│  O/A Levels & Quran            │             │  Projects & Study Plans        │
│                                │             │                                │
│  Filters:                      │             │  Filters:                      │
│  [Curriculum: IGCSE/IB/UK/US]  │             │  [Track: IELTS/Tech/Media]     │
│  [Subject: Maths/Sci/Quran]    │             │  [Level: Beg/Int/Adv]          │
│                                │             │                                │
│  CTA: "Match With a Tutor →"   │             │  CTA: "Enroll / Book Demo →"   │
└────────────────────────────────┘             └────────────────────────────────┘
```
- **Pros:** Maximum SEO specialization (`/tutoring` targets *"online O-Level maths tutor"*, `/courses` targets *"online Python/IELTS course"*).
- **Trade-offs:** Adds a 7th nav item (tighter header on 1024–1280px screens), duplicates maintenance across 2 pages, and splits discovery for parents wanting *both* Academic + Tech/Quran.
````

---

## 4. Visual Comparison: Tutoring Card vs. Course Card (Option B)

Look how much more natural and trustworthy each card & modal feels when its metadata matches what the service actually is:

```text
  TUTORING CARD & MODAL (Academic / Quran)        COURSE CARD & MODAL (IELTS / Tech / Media)
┌──────────────────────────────────────────┐    ┌──────────────────────────────────────────┐
│  [📘]  Academic Tutoring     1-on-1 Live │    │  [</>] Computer Courses     Beg – Interm │
│  Mathematics Tutoring                    │    │  Programming Languages (Python & Java)   │
│                                          │    │                                          │
│  Concept clarity & exam mastery for      │    │  Learn coding fundamentals and build     │
│  Algebra, Geometry & past papers.        │    │  practical projects in Python & Java.    │
│                                          │    │                                          │
│  🎓 IGCSE, O/A Level, IB  📅 Weekly Pace │    │  ⏱ 10–14 weeks   👥 1-on-1 & Group      │
│                                          │    │  📄 PDF Syllabus Plan                    │
│  [ View Details ]   [ Book Free Demo ↗ ] │    │  [ View Details ]   [ Book Free Demo ↗ ] │
└──────────────────────────────────────────┘    └──────────────────────────────────────────┘
   MODAL SPECS:                                    MODAL SPECS:
   • Curriculum / Boards  (instead of "Level")     • Skill Level     (Beginner → Interm)
   • Session Pace         (Ongoing / Weekly)       • Course Duration (10–14 weeks)
   • Class Format         (1-on-1 Live)            • Class Format    (1-on-1 & Small Group)
   • CTA: "Find a Tutor / Book Free Demo"          • PDF Syllabus Card + "Book Free Demo"
```

---

## 5. Homepage Evolution Mock (Option B)

Right now, the Homepage says `25+ Courses` in the hero and shows all 5 tracks flat in one bento grid. With **Option B**, the Homepage tells a much sharper story in 3 seconds:

```text
HOMEPAGE HERO METRICS
  Before:  [ 40+ Nationalities ]  [ 25+ Courses ]   [ 5 Global Curricula ]  [ 1-on-1 Mentorship ]
  After:   [ 40+ Nationalities ]  [ 27+ Programs ]  [ 5 Learning Tracks  ]  [ 1-on-1 Mentorship ]

HOMEPAGE "FIND YOUR BEST-FIT PROGRAM" SECTION
┌────────────────────────────────────────────────────────────────────────────┐
│  ACADEMIC & SKILL PROGRAMS                        [ Explore All Programs →]│
│  1-on-1 Tutoring & Structured Courses                                      │
├────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────┐  ┌─────────────────────────────────┐ │
│  │  1-ON-1 TUTORING  · Ongoing      │  │  STRUCTURED COURSES · Projects  │ │
│  │  📘 Academic Tutoring  (6)       │  │  🌐 Language & IELTS      (7)   │ │
│  │  📖 Quran Studies      (4)       │  │  💻 Computer & Coding     (7)   │ │
│  │                                  │  │  🎬 Video & Photo Editing (3)   │ │
│  │  Personalized pacing for school, │  │  Milestone-based tracks with    │ │
│  │  IGCSE, O/A Levels & Tajweed.    │  │  hands-on projects & PDF plans. │ │
│  │  [ Browse Tutoring → ]           │  │  [ Browse Courses → ]           │ │
│  └──────────────────────────────────┘  └─────────────────────────────────┘ │
│  (Or keep your 5-card visual bento grid, tagging each card cleanly with    │
│   a subtle "1-on-1 Tutoring" vs "Structured Course" micro-label!)          │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. "How Far Do You Want to Go?" — 4 Implementation Tiers

You don't have to rebuild everything at once. Pick the exact tier that fits your timeline and ambition:

| Tier | Scope | What Changes | Effort | Best If... |
|---|---|---|---|---|
| **Tier 1** *(Quick Rename)* | **Option A** | Rename visible copy `Courses` → `Programs` across Header, Hero, Banner, Footer & Admin labels. Keep `/courses` URL or alias `/programs`. | **~30 min** | You want the awkward wording fixed today with zero structural changes. |
| **Tier 2** *(Dual-Pillar Hub)* ⭐ | **Option B (Core)** | Everything in Tier 1 + add optional `programType: "tutoring" \| "course"` (inferred cleanly for existing 27 items, editable in Admin) + add the **All \| 1-on-1 Tutoring \| Courses** switcher on `/programs` + tailored Tutoring vs. Course labels on cards & modal + `/courses` → `/programs` seamless redirect. | **~1.5–2 hrs** | **Recommended sweet spot:** Clean, logical, zero extra nav clutter, big clarity jump for parents & learners. |
| **Tier 3** *(Smart Filters + Homepage Pillars)* | **Option B (Full)** | Everything in Tier 2 + context-aware filter bar (when in **Tutoring**, show Curriculum/Board filter instead of `Beginner/Advanced`; when in **Courses**, show `Level` filter) + Homepage 2-pillar visual framing + tailored `/request-tutor` form labels. | **~3–4 hrs** | You want the tutoring experience to feel bespoke for IGCSE / O-A Level / IB / GCC parents. |
| **Tier 4** *(Full SEO Split)* | **Option C** | Two dedicated top-level pages (`/tutoring` and `/courses`), separate nav links, independent SEO metadata/schema, and separate landing banners. | **~1 day** | You plan to run separate Google Ads / SEO campaigns specifically for *"Online Tutoring"* vs *"Online Skill Courses"*. |

---

## 7. Logical Backend, Admin & SEO Architecture (Zero Breaking Changes)

```mermaid
flowchart TD
    DB["Firestore: categories & courses\n(Keep collection names untouched!)"] --> M["Additive optional field:\nprogramType?: 'tutoring' | 'course'"]
    M --> Def["Smart Auto-Inference\nacademic, quran -> tutoring\ncomputer, media, ielts -> course"]
    M --> Adm["Admin Studio Toggle\nCategory & Item Editor:\n[ 1-on-1 Tutoring | Structured Course ]"]
    Def --> UI["Public /programs Page\n?type=tutoring | ?type=course\n?category=... | ?program=..."]
    UI --> SEO["URL & SEO Safety\n/courses -> permanent redirect / alias\nZero broken WhatsApp or Google links!"]
```

### Key Technical Safeguards
1. **Zero Database Migration Needed:** Existing Firestore collections (`courses`, `categories`) stay untouched. Adding optional `programType?: "tutoring" | "course"` is 100% additive—existing items auto-classify cleanly (e.g., `academic` & `quran` → `tutoring`; `computer`, `media`, & `IELTS` → `course`) and you can override any item anytime in Admin!
2. **Mixed Category Support (Languages!):** Notice `Language Courses` has *English / Urdu / Arabic* (often ongoing tutoring) AND *IELTS Preparation / Creative Writing* (structured courses). By allowing `programType` at the **item level** (inheriting from its category by default), *IELTS* can sit in **Courses** while *English / Arabic Tutoring* sits in **1-on-1 Tutoring**—totally logical!
3. **Zero Broken Links:** Keeping `/courses` redirecting cleanly to `/programs` (preserving `?category=` and `?course=` query parameters) guarantees every existing link shared on WhatsApp or indexed on Google keeps working 100%.

---

## 8. Logical Recommendation & Your Decisions

> [!TIP]
> **Recommended Path:** Go with **Option B at Tier 2** right now (rename to **Programs** + add the **All | 1-on-1 Tutoring | Courses** pillar switcher + tailored Tutoring vs. Course specs on cards & modal + `/courses` → `/programs` alias). It gives you 90% of the strategic clarity in ~2 hours without crowding the navbar—and you can layer on **Tier 3** (Curriculum/Exam-Board filtering) anytime later with zero rework.

---

## 9. Approved Tier 3 Implementation Roadmap (5 Doable Chunks: `P1` → `P5`)

> **Selected Scope:** **Option B · Tier 3** (`Programs` Dual-Pillar Hub + Context-Aware Filters + Tailored Tutoring/Course Cards & Modal + Homepage 2-Pillar Showcase + Tailored Request Form + Admin Controls).
> **URL Strategy:** `/programs` becomes the primary route; `/courses` cleanly redirects to `/programs` preserving all query parameters (`category`, `q`, `course` → `program`, `type`).

### Chunk P1 — Schema, Smart Inference, Backend APIs & `/programs` Route + `/courses` Redirect ✅
- [x] Add `ProgramType = "tutoring" | "course"`, `programType?: ProgramType`, and `curricula?: string[]` to `Course` & `CourseCategoryMeta` in `lib/courses.ts`, plus `inferProgramType(course, categoryMeta)` and `DEFAULT_CURRICULA_OPTIONS`.
- [x] Persist `programType` & `curricula` in `lib/store/catalog.ts` (`OPTIONAL_COURSE_KEYS`, `OPTIONAL_CATEGORY_KEYS`), `app/api/admin/courses/route.ts`, and `app/api/admin/categories/route.ts`.
- [x] Create `app/programs/page.tsx` with updated SEO metadata & JSON-LD breadcrumbs.
- [x] Convert `app/courses/page.tsx` into a permanent query-preserving redirect to `/programs` (maps `?course=<id>` → `?program=<id>` too so old shared links still open the exact modal).
- [x] Update `app/sitemap.ts` and `lib/announcements.ts` CTA presets to `/programs`.

### Chunk P2 — `/programs` Dual-Pillar Hub, Context-Aware Filters & Mobile UX ✅
- [x] Upgrade `components/courses/course-grid.tsx`:
  - Banner copy updated to **Programs** (*"1-on-1 Tutoring & Structured Courses"*).
  - Add top **3-way Pillar Switcher**: `All Programs` | `1-on-1 Tutoring` | `Structured Courses` (synced with `?type=tutoring | course`).
  - Add **context-aware secondary filters**: **Curriculum / Board** chips when in `1-on-1 Tutoring` (`All`, `IGCSE / O-Level`, `A-Level`, `IB`, `School / Grade 1–12`, `Quran & Tajweed`) vs. **Level** chips when in `Structured Courses` or `All`.
  - Group unfiltered `All Programs` view cleanly into two labeled sections (**1-on-1 Tutoring** and **Structured Courses**).
  - Mobile (`< md`): crisp 3-way segmented bar (`All | Tutoring | Courses`) above the compact dual-dropdown row (preserving the golden breathing cue).
  - Sync URL parameters cleanly to `/programs?type=...&category=...&q=...&program=...`.

### Chunk P3 — Tailored Tutoring vs. Course Cards & Modal ✅
- [x] Upgrade `components/courses/course-card.tsx` using `inferProgramType`:
  - **Tutoring cards:** display curriculum/focus metadata (e.g., `IGCSE · O/A Level · IB` or `Tajweed & Fluency`) + `Weekly / Flexible` pace + `1-on-1 Live` badge + **`Find Tutor ↗`** / **`Book Demo ↗`**.
  - **Course cards:** display skill level pill + fixed duration (`8–12 weeks`) + `PDF Plan` pill + **`Book Demo ↗`**.
- [x] Upgrade `components/courses/course-modal.tsx`:
  - **Tutoring modal:** Program Specs use Tutoring-native labels (`Curriculum / Boards`, `Session Pace`, `Class Format`, `Ideal For`) + primary CTA **`Find a Tutor · Free Demo`**.
  - **Course modal:** Program Specs use Course-native labels (`Skill Level`, `Duration`, `Class Format`, `Ideal For`) + PDF Plan card + primary CTA **`Book Free Demo`**.
  - Share link uses `/programs?program=<id>` and demo CTA passes `&programType=tutoring|course`.

### Chunk P4 — Global Navigation, Homepage 2-Pillar Showcase & Tailored Request Form ✅
- [x] Update links & labels (`Courses` → `Programs`, `/courses` → `/programs`) in `components/layout/header.tsx`, `components/layout/footer.tsx`, `components/layout/mobile-bar.tsx`, `components/about/about-view.tsx`, and `app/not-found.tsx`.
- [x] Update `components/home/hero.tsx` metric (`Courses` → `Programs`) and upgrade `components/home/course-catalog.tsx` into the **2-Pillar Homepage Showcase** (`1-on-1 Tutoring` vs. `Structured Courses` with direct `Browse Tutoring →` and `Browse Courses →` links + per-track pillar micro-labels).
- [x] Upgrade `components/admissions/tutor-request-form.tsx` to read `?programType=tutoring|course`:
  - Auto-select `"Home School / Skill Course Only"` curriculum when coming from a Skill Course.
  - Tailor header copy, button text, and WhatsApp inquiry summary (`1-on-1 Tutoring Request` vs. `Course Demo & Enrollment Request`).

### Chunk P5 — Admin Studio Controls & Final Verification ✅
- [x] Add **`Program Type`** (`Auto` / `1-on-1 Tutoring` / `Structured Course`) toggle & **`Curricula / Boards`** quick-select chips in `components/admin/course-editor-fields.tsx` and `components/admin/admin-categories-panel.tsx`.
- [x] Add `Type` filter (`All` / `Tutoring` / `Courses`) and subtle `Tutoring` / `Course` badge on admin cards in `app/admin/courses/page.tsx`, plus clean `Programs` naming in `components/admin/admin-shell.tsx`.
- [x] Run full verification: `npx tsc --noEmit`, `npm run lint`, verify `/courses` redirect preserves query params, and check all live routes (`/`, `/programs`, `/request-tutor`, `/admin/courses`, `/admin/categories`).

---

## 10. Chunk P6 — Full Codebase Rename (`courses` → `programs`) & Modular Optimization Plan

> **Goal:** Make the entire codebase 100% semantically consistent with **Programs**, break up the 3 oversized `1,000+` line monoliths, eliminate dead `isFeatured` wiring & duplicate helpers, and preserve 100% live Firestore & link compatibility.
>
> **Safety Guardrails (Untouched / Aliased):**
> - **Firestore collections (`"courses"`, `"categories"`) remain untouched** inside `lib/store/catalog.ts` — zero database migration risk (mirrors the `"faculty"` → Tutors pattern).
> - **`app/courses/page.tsx`** stays as the `308` redirect to `/programs`.
> - **`app/admin/courses/page.tsx`** becomes a redirect to `/admin/programs` so bookmarked admin URLs still work.
> - **`app/api/courses/[id]/plan/route.ts`** becomes a 1-line re-export of `app/api/programs/[id]/plan/route.ts` so previously shared PDF links never 404.

### Exact Rename & Split Map

| Current File / Folder | Target File / Folder | Purpose |
|---|---|---|
| `lib/courses.ts` | `lib/programs.ts` | Rename `Course*` types/helpers → `Program*`; centralize `normalizeToken` & `buildProgramWhatsappLink`; remove dead `isFeatured` UI wiring |
| `lib/course-themes.ts` | `lib/program-themes.ts` | Rename `COURSE_ICONS` / `getCourseIcon` → `PROGRAM_ICONS` / `getProgramIcon` |
| `lib/store/catalog.ts` | `lib/store/catalog.ts` | Rename CRUD exports (`readCourses` → `readPrograms`, etc.) while keeping Firestore `"courses"` collection intact |
| `hooks/use-catalog-data.ts` | `hooks/use-catalog-data.ts` | Fetch `/api/programs`, export `sortProgramsForDisplay`, return `{ categories, programs, loading, error }` |
| `app/api/courses/*` & `app/api/admin/courses/*` | `app/api/programs/*` & `app/api/admin/programs/*` | Canonical program API routes (+ 1-line PDF route alias at `/api/courses/[id]/plan`) |
| `components/courses/*` *(1,259-line monolith)* | `components/programs/*` (`program-hub.tsx`, `program-filters.tsx`, `program-filter-utils.ts`, `program-card.tsx`, `program-modal.tsx`) | Split into 5 clean, focused modules and remove `components/courses/` |
| `components/home/course-catalog.tsx` | `components/home/program-catalog.tsx` | Rename `CourseCatalog` → `ProgramCatalog` and update `app/page.tsx` |
| `components/admin/course-editor-fields.tsx` *(1,091 lines)* | `components/admin/program-editor-fields.tsx` + `program-pdf-uploader.tsx` + `program-teacher-picker.tsx` | Split editor into 3 modular components and remove `course-editor-fields.tsx` |
| `app/admin/courses/page.tsx` *(1,150 lines)* | `app/admin/programs/page.tsx` (+ `/admin/courses` redirect) | Canonical Admin Programs Studio + align Admin Dashboard & sidebar copy |

### Sub-Chunk Execution Order (`P6a` → `P6c`)

#### Chunk P6a — Core Domain, Themes, Store, Hook & API Routes ✅
- [x] Create `lib/programs.ts` & `lib/program-themes.ts` (centralizing `normalizeToken` & WhatsApp helpers); remove `lib/courses.ts` & `lib/course-themes.ts`.
- [x] Update `lib/store/catalog.ts`, `lib/seo.ts`, and `hooks/use-catalog-data.ts` to use `Program*` types and `/api/programs`.
- [x] Create `app/api/programs/route.ts`, `app/api/programs/[id]/plan/route.ts`, and `app/api/admin/programs/route.ts`; convert `app/api/courses/[id]/plan/route.ts` to a 1-line re-export; remove obsolete `app/api/courses/route.ts` & `app/api/admin/courses/route.ts`.
- [x] Update temporary imports in callers so `tsc` stays green.

#### Chunk P6b — Public UI Reorganization (`components/programs/` & `ProgramCatalog`) ✅
- [x] Create `components/programs/` splitting `course-grid.tsx` (1,259 lines) into:
  - `program-filter-utils.ts` (pillar/level/curriculum/query resolution helpers)
  - `program-filters.tsx` (Desktop pillar+track+context bar & Mobile segmented+dual-dropdown bar)
  - `program-card.tsx`
  - `program-modal.tsx`
  - `program-hub.tsx` (clean orchestrator)
- [x] Rename `components/home/course-catalog.tsx` → `components/home/program-catalog.tsx` (`ProgramCatalog`) and update `app/page.tsx`, `app/programs/page.tsx`, `components/admissions/tutor-request-form.tsx`, `components/reviews/leave-review-form.tsx`.
- [x] Remove legacy `components/courses/` folder and `components/home/course-catalog.tsx`.

#### Chunk P6c — Admin Studio Modularization (`/admin/programs`), Dead-Code Cleanup & Production Build Check ✅
- [x] Split `components/admin/course-editor-fields.tsx` (1,091 lines) into `program-editor-fields.tsx`, `program-pdf-uploader.tsx`, and `program-teacher-picker.tsx`; remove dead `isFeatured` draft/API wiring.
- [x] Move `app/admin/courses/page.tsx` → `app/admin/programs/page.tsx` (with clean `"Programs"` copy) and leave a lightweight redirect at `app/admin/courses/page.tsx`.
- [x] Update `app/admin/page.tsx`, `app/admin/categories/page.tsx`, `components/admin/admin-shell.tsx`, `components/admin/admin-context.tsx`, `components/admin/admin-categories-panel.tsx`, `components/admin/review-invites-panel.tsx` to use `/admin/programs` & `/api/programs`.
- [x] Final Verification: `npx tsc --noEmit`, `npm run lint`, `npm run build` (full production build), and live route verification across `/`, `/programs`, `/courses` redirect, `/admin/programs`, `/admin/courses` redirect, `/api/programs`, and `/api/courses/[id]/plan` alias.


