# Scholarlink Individual Tutor Page (`/tutors/[id]`) Restructuring Plan

> **Status:** Completed ✅ (B2 + A1 + Logical Single-Pass Mobile & Desktop Flow)  
> **Goal:** Eliminate all duplicate mobile blocks, placeholder/filler copy, and excessive scrolling on `/tutors/[id]` by enforcing a strict top-to-bottom parent reading order.

---

## 1. Strict Top-to-Bottom Reading Flow

1. **Compact Profile Header:** Portrait, Name, Role, Group/Mode pill, Rating badge (if reviewed), Back & Share icon. *(No repeated Degree/Languages inside hero.)*
2. **Single Primary CTA + Opt-In Contact:** **`Request This Tutor →`** + opt-in tutor direct contact (WhatsApp / Call / Email / LinkedIn / Portfolio). Shown **once** — sticky right column on desktop, top bar on mobile, never duplicated at the bottom.
3. **At-a-Glance Credentials Grid:** Qualification, Languages, Experience *(only if set)*, Availability *(only if set)*, and Custom Highlights *(max 4)*. Shown **once** right near the top on mobile (in sticky sidebar on desktop).
4. **Unified Teaching Card:** One single clean card combining real Bio *(omitted if empty)*, Subjects & Boards pills, and Class Highlights bullets *(only if set)*.
5. **Proof (Optional):** Compact CV thumbnail strip (~130px, click to zoom lightbox), slim Education timeline rows, and optional Intro Video embed — only rendered when populated.
6. **Programs Taught & Verified Reviews:** Compact clickable program rows + first 2 verified reviews with `"Show all X reviews"` expand toggle on mobile.
7. **Bottom Exit:** No `"How Booking Works"` filler card; either compact horizontal-swipe `"Meet Other Tutors"` on mobile (**B1**) or simple `← Back to All Tutors` link (**B2**).
