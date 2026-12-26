# Scholarlink Courses Page, Modal, Per-Course PDF Plans & Admin Studio Plan (`COURSES_OVERHAUL_PLAN.md`)

> **Status:** Completed (`K1`–`K5` ✅).
> **Companion Visual Spec:** [COURSES_VISUAL_SPEC.md](./COURSES_VISUAL_SPEC.md)
>
> **Core Principle ("Summary on Screen → Full Plan in PDF"):**
> Give parents and students a crisp, high-trust overview on `/courses` and inside the **View Details** modal (core specs, admin-defined custom fields, key highlights, verified reviews, and matching tutors), paired with a **per-course downloadable PDF plan** for the full weekly syllabus, curriculum details, and structure.
>
> **Backward Compatibility:** 100% additive optional fields on existing Firestore `courses` and `categories` documents — zero migrations, zero broken data.
> **Additional Cost:** \$0/month (reuses existing Firestore, Next.js API routes, and Cloudinary Free Tier).

---

## 1. Per-Course PDF Plan Architecture (Best-Practice Implementation)

### Why Direct Cloudinary Links Alone Are Fragile
1. Browsers ignore the HTML `download` attribute on cross-origin URLs (`res.cloudinary.com`), causing messy random filenames in a new tab instead of a clean download.
2. Cloudinary Free Tier restricts direct browser delivery of `image`/PDF assets unless a dashboard security flag is enabled.
3. Some admins may occasionally want to link an existing Google Drive PDF or local `/assets/docs/...` file instead of uploading.

### Recommended Architecture (Zero-Friction & Reliable Everywhere)
1. **Admin Upload (`POST /api/admin/sign-upload` extended with `kind: "course-plan"`):**
   - Admin picks a `.pdf` file (up to **10 MB**, client + server validated) inside the Course Editor drawer.
   - Uploads directly to Cloudinary as `resource_type: "raw"` under `folder: "scholarlink/course-plans"` (or admin can optionally paste a Google Drive / `/assets/docs/...` URL).
   - Stores metadata on the course doc: `planPdfUrl`, `planPdfPublicId`, `planPdfName`, `planPdfSizeBytes`, and optional `planPdfLabel` (e.g., *"Full 8-Week IELTS Syllabus & Band Guide"*).
   - Replacing or removing a PDF automatically deletes the previous `planPdfPublicId` from Cloudinary (`resource_type: "raw"`) to keep Free Tier storage clean.
2. **Branded Same-Origin Download & Preview Route (`GET /api/courses/[id]/plan`):**
   - Reads the course record from Firestore.
   - If hosted on Cloudinary (`planPdfPublicId`), fetches server-side using Cloudinary's signed `raw/download` API (works **100% reliably on Free Tier** regardless of account PDF restrictions); otherwise streams/redirects the configured safe HTTPS/local PDF URL.
   - Returns clean HTTP headers:
     - Default (`Download PDF`): `Content-Type: application/pdf` + `Content-Disposition: attachment; filename="Scholarlink-IELTS-Preparation-Plan.pdf"` → **instant branded download** on iOS Safari, Android Chrome, iPad, and Desktop!
     - Inline preview (`?preview=1`): `Content-Disposition: inline; filename="..."` → opens cleanly in browser tab for Desktop & Tablet users.
3. **Graceful Empty State:**
   - If a course does not have a course-specific PDF attached yet, the modal simply hides the PDF card (zero dead buttons), while the `/courses` bottom banner keeps the general **Academy Prospectus (PDF)** accessible.

---

## 2. Responsive & Dual-Theme UI/UX Blueprint

### Responsive Behavior Matrix
| Breakpoint | `/courses` Page & Grid | `CourseModal` ("View Details") | Per-Course PDF Plan Card |
|---|---|---|---|
| **Mobile (`< 640px`, 375–430px)** | 1-col cards; wrapped category pills; compact Level filter strip; bottom safe-area spacing above `MobileBar` | Native **Bottom Sheet** (`rounded-t-[1.5rem]`, drag pill, `max-h-[92svh]`, `overscroll-contain` body, pinned footer with `env(safe-area-inset-bottom)`) | Stacked layout: PDF icon + title/size on top, full-width `rounded-full` **Download PDF** + **Preview** buttons below for 1-thumb tapping |
| **Tablet (`640–1023px`, iPad Air / Mini)** | 2-col balanced grid (`sm:grid-cols-2`); spacious `p-5` cards; clean single-block filter header | Centered floating dialog (`max-w-xl` / `max-w-2xl`, `rounded-[1.75rem]`, `max-h-[88vh]`); 3-col Program Specs grid | Horizontal layout: PDF icon + title/subtitle left, `Preview` + `Download PDF` pills right |
| **Desktop (`>= 1024px`, 1280px+)** | 3-col grid (`xl:grid-cols-3`); subtle card hover elevation (`hover:-translate-y-0.5`); live count + reset filters; bottom Custom Subject + Prospectus banner | Centered `max-w-2xl` dialog over `bg-black/70 backdrop-blur-md`; keyboard `Esc` + `←`/`→` course stepping | Horizontal callout with hover polish, instant Preview in new tab + instant branded Download |

### Light Mode & Dark Mode Design System
| Element | Light Mode | Dark Mode |
|---|---|---|
| **Catalog Canvas** | Soft cool editorial tint (`#f4f7fb`) matching Homepage | Solid pure black (`#000000`) |
| **Filter Strip** | Pure `#ffffff` with hairline `border-slate-200/80` | `#09090b` with `border-white/10` |
| **Course Cards** | Pure `#ffffff`, `border-slate-200/90`, soft navy shadow, `hover:border-primary/35`, `rounded-full` pills | `#111115`, `border-white/10`, `hover:bg-[#17171d]`, `hover:border-accent/45`, `rounded-full` pills |
| **Category Color Themes** | 8 curated accessible presets (`blue`, `amber`, `emerald`, `indigo`, `rose`, `violet`, `teal`, `slate`) | Luminous dark translucent pills (`dark:bg-*-500/15 dark:text-*-300 dark:ring-1`) |
| **PDF Plan Callout Card** | Soft navy tint (`bg-primary/[0.04] border-primary/15`), navy icon tile, solid navy `Download PDF` pill + outlined `Preview` pill | Warm subtle gold tint (`bg-accent/[0.08] border-accent/25`), gold icon tile, luminous outlined-gold `Download PDF` pill (distinct from solid gold `Book Free Demo` footer CTA) |
| **Modal Pinned Footer** | Solid gold `Book Free Demo` + high-contrast emerald `WhatsApp` (pre-filled with exact course name) | Solid gold `Book Free Demo` + crisp emerald `WhatsApp` (fixes current low-contrast navy-on-black button) |
| **Icons Constraint** | Lucide icons only — **never use `Sparkles`** | Same clean icon set |

---

## 3. Backward-Compatible Schema (`lib/courses.ts`)

All new fields are strictly optional so existing Firestore docs continue working untouched:

```ts
export type CategoryColorTheme =
  | "blue"
  | "amber"
  | "emerald"
  | "indigo"
  | "rose"
  | "violet"
  | "teal"
  | "slate";

export interface CourseCustomField {
  label: string; // e.g. "Target Band", "Exam Boards", "Mock Tests", "Tutor Gender Option"
  value: string; // e.g. "Band 7.0 – 8.5+", "Cambridge / Edexcel / IB"
}

export interface CourseCategoryMeta {
  id: string;
  title: string;
  description: string;
  badgeClassName: string; // preserved for backward compatibility
  icon?: CourseIconKey;
  colorTheme?: CategoryColorTheme;
  sortOrder?: number;
  isArchived?: boolean;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string | null;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  level: string;
  category: CourseCategory;
  subcategory: string;
  icon: CourseIconKey;
  link: string;
  duration?: string;
  prerequisites?: string;
  // Summary & Customization
  classFormat?: string;          // e.g. "1-on-1 & Small Group"
  targetAudience?: string;       // e.g. "Academic & General Training"
  customFields?: CourseCustomField[]; // Unlimited per-course admin fields
  highlights?: string[];         // 3–4 crisp "Key Highlights" bullets
  isFeatured?: boolean;          // Optional "Popular" pill
  sortOrder?: number;            // Admin-controlled display order
  // Per-Course Downloadable PDF Plan
  planPdfUrl?: string;           // Cloudinary raw URL, /assets/docs/..., or external PDF URL
  planPdfPublicId?: string;      // Cloudinary public_id for signed download & cleanup
  planPdfName?: string;          // Original filename e.g. "IELTS-Course-Plan.pdf"
  planPdfSizeBytes?: number;     // File size in bytes for UI badge (e.g. "1.4 MB")
  planPdfLabel?: string;         // Optional custom headline e.g. "8-Week IELTS Study Plan"
  isArchived?: boolean;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string | null;
}
```

---

## 4. Finalized Implementation Roadmap (5 Doable Chunks)

### Chunk K1 — Data Schema, Theme Registry, PDF Download API & Safe Batch Backend ✅
- [x] Extend `Course` & `CourseCategoryMeta` in `lib/courses.ts` with optional summary, `customFields`, and `planPdf*` fields, plus curated default highlights & `buildCourseWhatsappLink(course, categoryTitle)`.
- [x] Create `lib/course-themes.ts` centralizing the 8-color dual-mode theme presets and shared Lucide icon registry (eliminating duplicated icon maps across `CourseCard`, `CourseCatalog`, and Admin).
- [x] Extend `lib/cloudinary.ts` & `app/api/admin/sign-upload/route.ts`:
  - Support signed `raw` PDF uploads to `scholarlink/course-plans` (max `10 MB`).
  - Add `createSignedRawDownloadUrl(publicId)` and `destroyCloudinaryRawAsset(publicId)` helpers.
- [x] Build `app/api/courses/[id]/plan/route.ts`:
  - Streams the course's PDF with branded filename (`Scholarlink-<slug>-Plan.pdf`) as `attachment` (or `inline` with `?preview=1`).
- [x] Fix `hooks/use-catalog-data.ts`: respect admin `sortOrder` and prevent `resolveCanonicalCategoryId` from hijacking newly created admin categories.
- [x] Upgrade `lib/store/catalog.ts`, `app/api/admin/courses/route.ts`, and `app/api/admin/categories/route.ts`:
  - Persist all new optional fields & clean up replaced/deleted Cloudinary raw PDFs.
  - Add atomic **safe category delete/archive** (`reassignToCategoryId` or `archiveCourses: true`) and **bulk course operations** (move category / archive / restore / reorder).

### Chunk K2 — `/courses` Page, Responsive Grid & `CourseCard` Overhaul (Light & Dark Mode) ✅
- [x] Upgrade `components/courses/course-grid.tsx`:
  - Dynamic future-proof banner copy + live program/track summary.
  - URL query synchronization (`?category=`, `?q=`, `?course=`) so filters and course modals are bookmarkable & shareable.
  - Compact secondary **Level filter** chips + live results counter + reset action.
  - Crisp `#f4f7fb` light canvas / `#000000` dark canvas, responsive `1 / 2 / 3`-col grid (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`), and bottom **"Need a Custom Subject?"** + Academy Prospectus banner.
- [x] Upgrade `components/courses/course-card.tsx`:
  - Full-card clickable interaction (`Book Demo` stops propagation).
  - Unified `rounded-full` pill buttons matching Scholarlink's top bar curvature.
  - Category-themed icon tile, explicit category label when in `All Courses`, quick-scan row (`duration` · `classFormat`), subtle `PDF Plan` badge when a PDF is attached, and optional `Popular` badge.
- [x] Sync `components/home/course-catalog.tsx` to use each category's admin-chosen `icon`, `colorTheme`, and `sortOrder` (still capped at top 5 tracks on homepage).

### Chunk K3 — Upgraded 3-Zone `CourseModal` + Per-Course PDF Plan Card ✅
- [x] Rebuild `components/courses/course-modal.tsx`:
  - Responsive 3-zone Mobile Bottom Sheet / Tablet & Desktop Centered Modal (`sticky header` + `overscroll-contain` scrollable body + `pinned bottom footer`).
  - Header with category-themed icon, category pill, **Share Course Link** button (`navigator.share` / clipboard copy with `"Copied!"` feedback), and Close button.
  - **Program Specs** grid merging standard fields (`Level`, `Duration`, `Class Format`, `Ideal For`) + unlimited **Admin Custom Fields** (`customFields`).
  - Concise **Key Highlights** checklist + **Prerequisites** callout (auto-hidden when blank).
  - Prominent **Full Course Plan (PDF)** callout card (`Download PDF` → `/api/courses/[id]/plan` + `Preview` → `?preview=1`, displaying custom label & file size; tailored styling for Light Mode, Dark Mode, Mobile, Tablet, and Desktop).
  - Auto-linked **Verified Reviews** rating/quote + **Specialist Tutors** chips (matching live Firestore reviews & tutors automatically).
  - Pinned footer with `rounded-full` **Book Free Demo** (gold) + **Inquire on WhatsApp** (high-contrast emerald, auto-prefilled with course name) + `← Prev / Next →` course stepper (with keyboard `←`/`→` support).

### Chunk K4 — Admin Catalog Studio: Unified Tabs, Safe Category Management & Quick Course Ops ✅
- [x] Extract `components/admin/admin-categories-panel.tsx` and add a unified **`Courses` | `Categories`** tab bar in `app/admin/courses/page.tsx` (keeping `app/admin/categories/page.tsx` seamlessly working via the same shared panel).
- [x] Upgrade **Categories Studio**:
  - Live course counts per category + 1-tap **"View Courses →"** filter shortcut.
  - **Visual Icon Grid Picker** + **8-Color Dual-Mode Theme Swatch Picker** (with live light/dark preview) + **Display Order (`↑`/`↓`)**.
  - **Safe Delete / Archive Dialog** requiring course reassignment (or archive-together) whenever a category contains courses — zero orphaned courses.
- [x] Upgrade **Courses List Management**:
  - Show subtle `PDF` badge on course cards that have a PDF plan attached + quick filter (`All` / `Has PDF` / `Missing PDF`).
  - **1-Tap Move Category**, **Duplicate Course**, **Display Order (`↑`/`↓`)**, and **Multi-Select Bulk Bar** (Move / Archive / Restore).

### Chunk K5 — Admin Course Editor: Custom Fields Builder, PDF Uploader & Live Preview ✅
- [x] Upgrade the `AdminEditorDrawer` in `app/admin/courses/page.tsx`:
  - **Visual Icon Grid Picker** & **WhatsApp Counselor preset selector** (`Primary` / `Secondary` / `Custom`).
  - **Unlimited Custom Fields Builder (`Label` + `Value`)** with 1-tap starter templates (*IELTS*, *O/A Levels*, *Quran*, *Coding*) + reorder/remove.
  - **Key Highlights Builder**, Class Format selector, Target Audience, and `Popular` toggle.
  - **Per-Course PDF Plan Manager**: drag/select `.pdf` (up to 10 MB, signed Cloudinary `raw` upload with loading state) OR paste external PDF URL, optional custom PDF title, file size indicator, `Preview PDF`, `Replace`, and `Remove`.
  - **True Live Preview:** Toggle between **Card Preview** and **Full Modal Preview** (reflecting actual category color, custom fields, and attached PDF card) before saving.

---

## 5. Verification Checklist (Run After Every Chunk)
- `npx tsc --noEmit` (`0` errors) and `npm run lint` (`✔ No ESLint warnings or errors`, zero `Sparkles` icons).
- Visual & responsive verification across **Light Mode** and **Dark Mode** at Mobile (`390px`), Tablet (`768px` / `820px`), and Desktop (`1280px+`).
- End-to-end PDF & Admin flow: create category with custom icon/color → create course with custom IELTS fields + upload `.pdf` plan → verify `PDF Plan` badge on `/courses` → test `Download PDF` (clean branded filename) & `Preview` in modal → reassign course → safely delete category.
