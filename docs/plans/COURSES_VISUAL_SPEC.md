# Scholarlink Courses, Modal & PDF Plan Visual Spec (`COURSES_VISUAL_SPEC.md`)

> Companion visual specification to [COURSES_OVERHAUL_PLAN.md](./COURSES_OVERHAUL_PLAN.md).
> **Core UX Principle:** Crisp summary on screen (quick specs, custom fields, key highlights, reviews) → **Download Course Plan (PDF)** for the complete syllabus, weekly plan, and full details.

---

## 1. Modal Type & Responsive Anatomy

- **Mobile (`< 640px`):** Native **Bottom Sheet** (`rounded-t-[1.5rem]`, top drag handle, `max-h-[92svh]`, safe-area pinned footer).
- **Tablet (`640–1023px`) & Desktop (`>= 1024px`):** Centered floating modal (`max-w-2xl`, `rounded-[1.75rem]`) over `bg-black/70 backdrop-blur-md`.
- **3-Zone Scroll Layout:** Sticky Header · Scrollable Middle (`overscroll-contain`) · **Pinned Bottom Action Bar**.

```text
+-------------------------------------------------------------------+
|  [Icon]  LANGUAGE COURSES (amber pill)            [Share]  [ X ]  |  <- STICKY HEADER
|          IELTS Preparation                                        |
|          Exam Prep · 1-on-1 & Small Group                         |
+-------------------------------------------------------------------+
|  Band-focused preparation for Reading, Writing, Listening, and    |  <- SCROLLABLE BODY
|  Speaking with timed full-length mocks & line-by-line feedback.   |
|                                                                   |
|  PROGRAM SPECS  (Standard + Unlimited Admin Custom Fields)        |
|  +--------------------+ +--------------------+ +----------------+ |
|  | LEVEL              | | DURATION           | | CLASS FORMAT   | |
|  | Interm. - Advanced | | 8-10 weeks         | | 1-on-1 & Group | |
|  +--------------------+ +--------------------+ +----------------+ |
|  | TARGET BAND *      | | MOCK TESTS *       | | WRITING *      | |
|  | Band 7.0 - 8.5+    | | 4 Full Timed Mocks | | Task 1 & 2     | |
|  +--------------------+ +--------------------+ +----------------+ |
|                                                                   |
|  KEY HIGHLIGHTS                                                   |
|  (v) Diagnostic band check before class #1                        |
|  (v) Line-by-line Task 1 & 2 essay scoring with band rubrics      |
|  (v) Recorded Speaking Part 1-3 mock interviews                   |
|                                                                   |
|  +--------------------------------------------------------------+ |
|  | [PDF]  FULL COURSE PLAN (PDF)        [Preview] [Download PDF]| |  <- DEDICATED PDF CARD
|  |        8-Week IELTS Syllabus, Milestones & Structure · 1.4MB | |     (stacks on mobile)
|  +--------------------------------------------------------------+ |
|                                                                   |
|  PREREQUISITES   [ ! ] Basic conversational English (B1+)         |
|  VERIFIED PROOF  [ ★ 5.0 · 4 Reviews -> ]  [ Specialist Tutors ]  |
+-------------------------------------------------------------------+
|  [< Prev]   [ Book Free Demo -> ]   [ Inquire on WhatsApp ]  [>]  |  <- PINNED FOOTER
+-------------------------------------------------------------------+
```

---

## 2. Per-Course PDF Plan Flow (Admin → Parent)

1. **Admin uploads a `.pdf` (up to 10 MB)** right inside the Course Editor drawer (or pastes an external PDF link), with an optional custom title (e.g., *"8-Week IELTS Study Plan & Band Rubric"*).
2. **`/courses` Card:** Automatically displays a subtle **`PDF Plan`** badge on cards that have a PDF attached.
3. **`CourseModal`:** Displays the **Full Course Plan (PDF)** callout card right under the summary:
   - **Download PDF** calls `/api/courses/[id]/plan` → instant branded download (`Scholarlink-IELTS-Preparation-Plan.pdf`) on iOS, Android, iPad, and Desktop.
   - **Preview** calls `/api/courses/[id]/plan?preview=1` → opens cleanly inline in a new browser tab.
4. **No PDF yet?** The PDF card hides gracefully with zero broken buttons, while the bottom of `/courses` keeps the general Academy Prospectus PDF available.

---

## 3. Admin Customization Matrix

| Layer | What Admin Controls | Required? |
|---|---|---|
| **Core Identity** | Title, Category, Subcategory, Level, Summary Description, Visual Icon Grid Picker | Required |
| **Program Specs** | Duration, Class Format (`1-on-1 & Small Group`, etc.), Ideal For / Target Audience, Prerequisites | Optional |
| **Custom Fields (`+ Add Field`)** | **Unlimited per-course `Label → Value` pairs** (e.g. IELTS: *Target Band*, *Mock Tests*, *Exam Body*; Maths: *Exam Boards*; Quran: *Tutor Gender Option*) | Optional |
| **Key Highlights** | 3–4 short bullet takeaways (keeps modal scannable; full syllabus lives in the PDF) | Optional |
| **Course Plan (PDF)** | Upload `.pdf` (up to 10 MB via Cloudinary `raw`) or paste URL, custom PDF title, Preview / Replace / Remove, plus `PDF` status badge & filter in Admin list | Optional |
| **Merchandising & Inquiry** | `Popular` badge toggle, Display Order (`↑`/`↓`), WhatsApp Counselor preset (auto-fills course title into WhatsApp message) | Optional |
| **Category Studio** | Add/Edit/Archive/Delete tracks, **Visual Icon Picker**, **8-color Light+Dark Swatch**, Display Order, and **Safe Delete with Course Reassignment** | Built-in |
| **Social Proof** | Matching Verified Course Reviews & Specialist Tutors | Automatic |

---

## 4. Responsive & Light/Dark Polish Summary

| Area | Light Mode | Dark Mode |
|---|---|---|
| **`/courses` Grid** | `#f4f7fb` canvas · elevated `#ffffff` cards · 1-col mobile / 2-col tablet / 3-col desktop | `#000000` canvas · `#111115` cards · luminous translucent category pills |
| **PDF Plan Callout** | Soft navy card (`bg-primary/[0.04]`) · navy `Download PDF` pill + outlined `Preview` | Subtle gold-tinted card (`bg-accent/[0.08]`) · gold-outlined `Download PDF` pill (keeps footer's solid gold `Book Free Demo` #1) |
| **Action Pills** | Unified `rounded-full` buttons everywhere | Unified `rounded-full` buttons + crisp emerald WhatsApp button (high contrast on `#0d0d10`) |
