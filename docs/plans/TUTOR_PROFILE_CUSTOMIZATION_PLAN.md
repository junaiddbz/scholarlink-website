# Scholarlink Customizable Tutor Profiles & Card Preview Plan

> **Status:** Completed ✅ (P1 + T1 + V1 + Section 5 Mobile Overhaul)  
> **Goal:** Turn every `/tutors/[id]` page into a rich, high-trust, tutor-customizable portfolio with zero awkward empty space, remove the generic academy WhatsApp button (keeping **`Request This Tutor →`** as the primary CTA), and empower tutors via `/portal/tutor` to showcase their CV (as compact zoomable images), credentials, teaching approach, and opt-in contact details.

---

## 1. Immediate CTA & Contact Cleanup

1. **Remove Generic Academy WhatsApp Button:** Remove the `Inquire on WhatsApp` button on `/tutors/[id]` that routes to one fixed academy number.
2. **Keep Single Primary CTA:** **`Request This Tutor →`** stays front-and-center in the sticky card (pre-filling `/request-tutor?source=tutor-profile&tutorId=...&tutorName=...`).
3. **Tutor-Controlled Public Contact (Opt-In):**
   - Tutors can individually toggle **Show Phone / WhatsApp publicly** and **Show Email publicly** (both off by default for privacy), plus add optional **LinkedIn / Portfolio** links.

---

## 2. Modular Sections to Fill `/tutors/[id]` Meaningfully

1. **Compact Image-Based CV / Resume Viewer:** Upload 1–2 CV images (auto-compressed WebP via Cloudinary), displayed as a sleek ~160px thumbnail strip with a **`View Full CV`** zoomable lightbox modal.
2. **Education & Certifications Timeline:** Structured degree/certificate entries (`Title`, `Institution`, `Year`).
3. **Teaching Approach & Class Highlights:** 3–5 concise bullets explaining how classes work.
4. **Boards, Curricula & Levels Taught:** Crisp selectable chips (`IGCSE`, `O/A Levels`, `IB`, `SAT / IELTS`, `Quran & Tajweed`, etc.).
5. **Optional Intro / Demo Video:** Embedded 16:9 YouTube/Shorts intro clip (`youtube-nocookie.com`).
6. **Custom Profile Highlights (Max 4):** Flexible key-value stat tiles (`Students Taught: 120+`, `Trial Class: Free 30-Min`, etc.) in an adaptive 2-column grid.
7. **Always-Balanced Baseline:** Clean 3-step booking reassurance strip under **`Request This Tutor →`** so even minimal profiles have zero dead whitespace.

---

## 3. Tutor Card Preview Options

- **T1 *(Recommended)*:** Keep our clean buttonless card and add subtle footer proof micro-badges (`CV`, `Video`, `N programs`) only when present.
- **T2:** Add an Exam Boards line above the 2-line bio.
- **T3:** Keep `<TutorCard />` unchanged.

---

## 4. Tutor Portal (`/portal/tutor`) & Admin Studio Sync

- Organize `TutorUpdateForm` into 4 clean collapsible sections (Basic Info, Teaching & Credentials, CV Image(s) & Intro Video, Contact Visibility & Links), preserving the existing `autoApproveEdits` moderation workflow and mirroring all fields in `/portal/admin/tutors`.

---

## 5. Mobile View & `/tutors` Directory Optimization

- **Single Total Count Only:** Replace `X Tutors · Y Lead Tutors · Z Subject Specialists` with simply **`X Tutors`**.
- **Symmetrical Mobile Filter Bar:** Crisp 3-column segmented control on mobile (`All` · `Lead` · `Subject`) with hidden redundant count text unless filtering.
- **Zero Rating Overlap on `<TutorCard />`:** Move `★ 5.0` rating out of the crowded top role row into the clean bottom-left footer slot directly across from `View profile →` (alongside optional `CV` / `Video` micro-badges), and cap mobile expertise tags to 2 + `+N` so cards stay single-row and uniform.
- **Mobile-First `/tutors/[id]` CTA:** Add a compact quick-action bar right below the profile hero on mobile (`Request This Tutor →` + opt-in contact icons) so the primary CTA is never buried at the bottom.
