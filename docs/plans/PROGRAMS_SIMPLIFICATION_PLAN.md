# Scholarlink — Dedicated Academic Tutoring & Courses Architecture Plan

> **Core Decision:** Split **Academic Tutoring** (`/academic-tutoring`) and **Courses** (`/courses`) into **two dedicated, SEO-focused pages**, eliminate all Homepage card redundancy with a unified 2-Zone Bento, fix the broken Homepage **"Explore Programs"** button, and remove `"Quran Courses"` / `"Language Courses"` from Academic Tutoring.
> **Future-Ready:** Keeps `/courses` completely independent so **recorded / video-form courses** (trailers, lesson modules, self-paced enrollments) can be added later without cluttering Academic Tutoring.
> **Data Safety:** Zero Firestore schema migrations required. Unified `/admin/programs` studio powers both pages cleanly.

---

## 1. Why Separate Pages (`/academic-tutoring` + `/courses`) Is the Right Move

| Dimension | Single `/programs` Page (Old) | Separate `/academic-tutoring` & `/courses` Pages (New) |
|---|---|---|
| **UX & Filter Simplicity** | 3 stacked filter rows (`16+` pills), duplicate `All Programs`, irrelevant `Level` pills on school subjects | **Zero pillar switcher needed.** `/academic-tutoring` only shows Exam Board chips; `/courses` only shows Course tracks + compact `Level` dropdown |
| **Future Video Courses** | Hard to mix self-paced video modules/players with ongoing 1-on-1 school tutoring on one page | `/courses` can evolve freely (`Live Courses` + `Self-Paced Video Courses`, previews, syllabus players) without touching `/academic-tutoring` |
| **SEO Authority** | Generic `/programs` dilutes search intent | Two laser-focused landing pages: `/academic-tutoring` ranks for *"IGCSE / O-Level / A-Level / IB online tutors"*; `/courses` ranks for *"online computer, Quran, IELTS & media courses"* (also recovers existing `/courses` URL equity) |
| **Mental Clarity** | "1-on-1 Tutoring" vs. "Academic Tutoring" vs. "Quran Courses" collided | 100% honest split: **Academic Tutoring** = school & college subjects; **Courses** = Computer, Language, Quran & Creative Media courses |

### Why `/academic-tutoring` (Instead of `/tutoring`)?
You already have a **`/tutors`** page (`Tutors` in the navbar). Naming the route **`/academic-tutoring`** avoids any confusion between `/tutoring` and `/tutors`, matches your exact terminology (**Academic Tutoring**), and puts the exact high-intent search phrase right in the URL slug. *(We can also add a clean redirect from `/tutoring` → `/academic-tutoring` just in case anyone types it!)*

---

## 2. Bug Fix Included — Homepage "Explore Programs" Button

**Root Cause Found in [`components/home/hero.tsx`](file:///c:/Users/jaxre/OneDrive%20-%20Higher%20Education%20Commission/Documents/PROJECTS/Scholarlink/components/home/hero.tsx#L261-L270):**
- In `ProgramCatalog`, the section anchor was renamed to `<section id="programs">`, while `Hero` still called `document.getElementById("courses")` and `href="#courses"` on both **"Explore Programs"** and **"Scroll to explore"**—so `event.preventDefault()` blocked the click and nothing scrolled.
- **Fix:** Update both `href` and `getElementById` in `Hero` to `"programs"` (plus clean up the handler name to `handleScrollToPrograms`).

---

## 3. Source-of-Truth Classification (Fixes Misplaced Quran & Language Courses)

```mermaid
flowchart TD
    S["Scholarlink Offerings"] --> T["/academic-tutoring (Academic Tutoring)"]
    S --> C["/courses (Courses)"]

    T --> T1["Sciences (Physics, Chemistry, Biology, Triple Science)"]
    T --> T2["Mathematics & Humanities"]
    T --> T3["Any School / College Subject (On-Demand 1-on-1)"]

    C --> C1["Computer Courses (7)"]
    C --> C2["Language Courses (6)"]
    C --> C3["Quran Courses (4)"]
    C --> C4["Video & Photo Editing (3)"]
    C -. "Future" .-> C5["Recorded / Video Courses"]
```

- **Inference Fix (`lib/programs.ts`):**
  - **Only `academic` category** (or items explicitly marked `programType: "tutoring"` in Admin) belongs to **Academic Tutoring** (`/academic-tutoring`).
  - **Every other category** (`computer`, `language`, `quran`, `media`, and any future course tracks) belongs to **Courses** (`/courses`).
  - **Zero splitting:** `Quran Courses` and `Language Courses` stay completely inside `/courses` (and if you want school `English` in Academic Tutoring, you can flip its category/type in `/admin/programs` in 10 seconds).
- **Terminology Cleanup Everywhere:** Replace `"1-on-1 Tutoring"` pillar label → **`Academic Tutoring`** and `"Structured Courses"` → **`Courses`**.

---

## 4. Visual Wireframes (Zero Redundancy)

### A. Homepage — Unified 2-Zone Bento (`components/home/program-catalog.tsx`)
Deletes the redundant `2 + 5` double-stack so every pillar and course category appears **exactly once**:

```text
LEARNING PROGRAMS
Academic Tutoring & Specialized Courses                 [Prospectus (PDF)]
──────────────────────────────────────────────────────────────────────────────────────────────────

┌──────────────────────────────────────────────┐  ┌──────────────────────────────────────────────┐
│ [Icon]  ACADEMIC TUTORING       Live 1-on-1  │  │ [Icon]  COURSES                 20 Courses   │
│                                              │  │                                              │
│ Personalized 1-on-1 school & college subject │  │ Goal-driven tech, language, Quran & creative │
│ tutoring aligned with your exam board.       │  │ courses with structured milestones & PDFs.   │
│                                              │  │                                              │
│ [Mathematics] [Physics] [Chemistry]          │  │ ┌───────────────────┐ ┌────────────────────┐ │
│ [Biology] [Triple Science] [Humanities]      │  │ │ [</>] Computer    │ │ [Aa] Language      │ │
│ [+ Any School or College Subject]            │  │ │       Courses     │ │      Courses       │ │
│                                              │  │ │ 7 Courses       → │ │ 6 Courses        → │ │
│ Boards: IGCSE · O/A Level · IB · US · GCC    │  │ └───────────────────┘ └────────────────────┘ │
│                                              │  │ ┌───────────────────┐ ┌────────────────────┐ │
│ [ Explore Academic Tutoring → ]              │  │ │ [📖] Quran        │ │ [🎬] Video & Photo │ │
│   or Request Any Subject →                   │  │ │      Courses      │ │      Editing       │ │
│                                              │  │ │ 4 Courses       → │ │ 3 Courses        → │ │
│   links to /academic-tutoring                │  │ └───────────────────┘ └────────────────────┘ │
└──────────────────────────────────────────────┘  │                      Explore All Courses →   │
                                                  │              links to /courses?category=...  │
                                                  └──────────────────────────────────────────────┘
```

- **Mobile (`< md`):** Stacks cleanly into 2 concise blocks: (1) **Academic Tutoring** card (`Explore Academic Tutoring →`), (2) **Courses** header + 4 compact clickable category rows (`Computer Courses (7) →`, `Language Courses (6) →`, `Quran Courses (4) →`, `Video & Photo Editing (3) →`).

---

### B. Dedicated `/academic-tutoring` Page
Focused, calm, built specifically for parents & students seeking school/college subject tutors:

```text
HOME / ACADEMIC TUTORING
Academic Tutoring
Personalized 1-on-1 live tutoring for school, IGCSE, O/A Level, IB & college subjects.
[ Search subjects, e.g. Physics, Maths, IGCSE, Calculus... ]
──────────────────────────────────────────────────────────────────────────────────────────
BOARD:  [ ● All ]  [ IGCSE / O-Level ]  [ A-Level ]  [ IB ]  [ School & College ]  6 shown
──────────────────────────────────────────────────────────────────────────────────────────
[ Mathematics Tutoring ]   [ Physics ]            [ Chemistry ]
[ Biology ]                [ Triple Science ]     [ Humanities ]

┌────────────────────────────────────────────────────────────────────────────────────────┐
│ Don't see your exact subject?                                                          │
│ We offer 1-on-1 Academic Tutoring across virtually any school or college subject       │
│ (English, Economics, Accounting, Computer Science, Calculus, SAT, and more).           │
│                                                  [ Request a Custom Subject Tutor → ]  │
└────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Zero pillar switcher, zero course category clutter, zero `Level` pills, zero Quran tags.**
- SEO: Dedicated `<title>` (*"Online Academic Tutoring | IGCSE, O/A Level, IB & School Tutors — Scholarlink"*), tailored meta description, canonical URL, and `Service` / `ItemList` JSON-LD.

---

### C. Dedicated `/courses` Page *(Future-Ready for Video Courses)*
Clean, dedicated course catalog built for structured skill, language, Quran, and creative courses:

```text
HOME / COURSES
Courses
Structured, goal-driven courses in Tech, Languages, Quran & Creative Media with syllabus PDFs.
[ Search courses, e.g. IELTS, Python, Canva, Nazra Quran, AI... ]
──────────────────────────────────────────────────────────────────────────────────────────
[ ● All Courses (20) ] [ Computer (7) ] [ Languages (6) ] [ Quran (4) ] [ Video & Photo (3) ]
                                                                          [ Level: All ▾ ]
──────────────────────────────────────────────────────────────────────────────────────────
[ AI Basics ]              [ Python & Java ]      [ Machine Learning ]
[ IELTS Preparation ]      [ Spoken English ]     [ Nazra Quran ]       ...
```
- **Single calm row** on desktop (4 course tracks + 1 compact `Level: All ▾` dropdown).
- **Mobile (`< md`):** Compact dual pill row (`All Courses (20) ▾` with the golden breathing cue + `Level: All ▾`) — no extra segmented bar needed!
- **Future Video Courses Slot:** When you add recorded video courses later, `/courses` is already cleanly isolated to support a `Delivery: All | Live Classes | Video Courses` filter and video course detail pages (`/courses/[slug]`) with zero rework to Academic Tutoring.
- SEO: Dedicated `<title>` (*"Online Courses | Computer, Quran, Language & Creative Media — Scholarlink"*), canonical `/courses` URL (no longer a redirect!), and `Course` / `ItemList` JSON-LD.

---

### D. Navigation & Legacy URL Compatibility

#### Top Navbar Decision (2 Clean Options — Pick Your Favorite)
- **Option N1 — Direct Top-Level Links *(Recommended for SEO & zero extra clicks)*:**
  `Home` · `Academic Tutoring` · `Courses` · `Tutors` · `Reviews` · `Admissions` · `About`
  *(Slightly tighter desktop nav spacing `gap-4 xl:gap-5` so all 7 links fit comfortably on `lg` 1024px+ without crowding; both appear directly in the mobile drawer too.)*
- **Option N2 — Compact `Programs ▾` Dropdown (6 Top Links):**
  `Home` · `Programs ▾` (`Academic Tutoring` + `Courses`) · `Tutors` · `Reviews` · `Admissions` · `About`
  *(Keeps the header bar super minimal on desktop; shows both `Academic Tutoring` and `Courses` directly in the mobile drawer.)*

#### Smart Redirects & Zero Broken Links
| Route | Behavior |
|---|---|
| **`/academic-tutoring`** | Primary Academic Tutoring page (`200 OK`) |
| **`/courses`** | Primary Courses page (`200 OK` — replaces old `308` redirect!) |
| **`/tutoring`** | Clean `308` redirect → `/academic-tutoring` |
| **`/programs`** | Smart query-preserving router: `?type=tutoring` or `?category=academic` → `/academic-tutoring`; `?type=course` or course categories → `/courses`; plain `/programs` → clean redirect or 2-card choice hub *(recommended: smart redirect to `/courses` unless academic, or keep as a crisp 2-pillar hub so no old `/programs` link ever breaks!)* |
| **`/admin/programs`** | Stays as ONE unified Admin Studio managing both Academic Tutoring & Courses (`Academic Tutoring` / `Course` type tabs) |
| **`/api/programs` & `/api/courses/[id]/plan`** | Both stay intact (zero API/PDF link breakage) |

---

## 5. Execution Plan (3 Clean Chunks)

### Chunk S1 — Core Classification, Hero Bug Fix & Shared Catalog Filters ✅
- [x] **Fix Hero button bug** in `components/home/hero.tsx`: update `href="#courses"` and `document.getElementById("courses")` → `"programs"` so **"Explore Programs"** and **"Scroll to explore"** scroll smoothly to the Homepage catalog section.
- [x] **Fix classification in `lib/programs.ts`:**
  - `inferCategoryProgramType()` & `inferProgramType()` default **only `academic`** to `"tutoring"`; all other tracks (`computer`, `language`, `quran`, `media`, etc.) default to `"course"`.
  - Remove `"Quran & Tajweed"` from academic curriculum tags; update `"GCC / School Grades 1–12"` filter label to `"School & College"`.
- [x] Refactor `components/programs/program-hub.tsx` & `program-filters.tsx` to support clean single-mode rendering (`mode="tutoring"` for `/academic-tutoring`, `mode="course"` for `/courses`) with zero redundant rows, plus the **"Don't see your subject?"** custom Academic Tutoring callout card.
- [x] Update `program-card.tsx` & `program-modal.tsx` labels (`Academic Tutoring` / `Course`) and share URLs (`/academic-tutoring?program=<id>` vs. `/courses?course=<id>`).

### Chunk S2 — Dedicated `/academic-tutoring` & `/courses` Routes, SEO & Navigation ✅
- [x] Create `app/academic-tutoring/page.tsx` with dedicated SEO metadata, canonical URL, breadcrumb + `ItemList` JSON-LD, rendering `<ProgramHub mode="tutoring" />`.
- [x] Replace `app/courses/page.tsx` redirect with the real dedicated **Courses** page (`<ProgramHub mode="course" />`), dedicated SEO metadata, canonical URL, and `ItemList` JSON-LD.
- [x] Convert `app/programs/page.tsx` into a smart query-preserving router (routes academic queries/IDs → `/academic-tutoring` and course queries/IDs → `/courses`) and add `app/tutoring/page.tsx` → `/academic-tutoring` redirect.
- [x] Update `app/sitemap.ts`, `lib/announcements.ts`, `components/layout/header.tsx`, `components/layout/footer.tsx`, `components/layout/mobile-bar.tsx`, `components/about/about-view.tsx`, and `app/not-found.tsx` with the chosen navbar structure and both dedicated routes.

### Chunk S3 — Homepage 2-Zone Bento, Request Form, Admin Copy & Full Verification ✅
- [x] Rebuild `components/home/program-catalog.tsx` into the **Zero-Redundancy 2-Zone Bento** (Left: **Academic Tutoring** → `/academic-tutoring`; Right: **Courses** 2×2 track grid → `/courses?category=<id>`).
- [x] Align copy in `components/admissions/tutor-request-form.tsx`, `app/admin/programs/page.tsx`, `components/admin/program-editor-fields.tsx`, and `components/admin/admin-categories-panel.tsx` (`Academic Tutoring` vs. `Course`).
- [x] Run full verification: `npx tsc --noEmit`, `npm run lint`, `npm run build`, and live route checks across `/`, `/academic-tutoring`, `/courses`, `/tutoring`, `/programs`, `/request-tutor`, `/admin/programs`, and `/sitemap.xml`.
