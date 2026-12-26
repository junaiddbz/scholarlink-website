# Scholarlink Mobile-First Admin Panel Overhaul (`ADMIN_PLAN.md`)

> **Goal:** Make `/admin` effortless to use on phones and desktops — fast approvals, slide-over mobile editors, live dashboard metrics, and full state persistence (session, unsaved drafts, filter/tab memory, and instant SWR data cache).

---

## Chunk A1 — Navigation Shell, State Persistence & Live Command Center ✅
- [x] Configure explicit Firebase `browserLocalPersistence` in `lib/firebase-client.ts` + session-cached admin verification in `AdminGuard` (zero loading flash between admin pages).
- [x] Build `lib/admin-persistence.ts` (`usePersistedState`, `useAdminDraft`, `sessionStorage` SWR list cache, and last-visited admin route memory).
- [x] Build `AdminProvider` (`components/admin/admin-context.tsx`) with shared live module counts (`pendingReviews`, `liveCourses`, `activeFaculty`, `liveAnnouncements`, `categories`) and floating toast notifications (`notifySuccess` / `notifyError`).
- [x] Build responsive `AdminShell` (`components/admin/admin-shell.tsx`):
  - Mobile: compact sticky top bar + native-style bottom tab bar (`Home`, `Reviews` with live pending badge, `Courses`, `Faculty`, `More` sheet for *Announcements*, *Categories*, *Live Site*, *Sign Out*).
  - Desktop: crisp fixed sidebar with live counts, theme toggle, and solid-black OLED dark mode + porcelain light mode styling.
- [x] Build reusable `AdminEditorDrawer` (`components/admin/admin-editor-drawer.tsx`) — slide-up bottom sheet on mobile, right-side drawer on desktop with sticky footer.
- [x] Rebuild `/admin` (`app/admin/page.tsx`) as a **Live Command Center** with pending-review attention banner, live stat tiles, and 1-tap quick actions.

## Chunk A2 — Mobile-First Reviews & Announcements Modules ✅
- [x] Migrate `/admin/reviews` onto `AdminShell` + `AdminEditorDrawer`:
  - Persisted active queue tab (`Pending` / `Published` / `All`) & search filter + auto-saved review drafts + SWR list cache.
  - Large thumb-friendly mobile `Approve` / `Approve & Feature` buttons, `?invite=1` deep-link opening Invite Generator, and floating toast feedback.
- [x] Migrate `/admin/announcements` onto `AdminShell` + `AdminEditorDrawer`:
  - Persisted status filter (`All` / `Live` / `Scheduled` / `Draft / Expired`) & search + auto-saved announcement drafts + SWR list cache.
  - 1-tap **Publish Now / Set Draft** and **Pin / Unpin** toggles right on each card + `?new=1` deep-link.

## Chunk A3 — Mobile-First Courses, Categories & Faculty Modules ✅
- [x] Migrate `/admin/courses` onto `AdminShell` + `AdminEditorDrawer`:
  - Instant search + category & `Active / Archived / All` filter chips (persisted), SWR list cache, auto-saved course drafts, 1-tap Archive/Restore, and `?new=1` deep-link.
- [x] Migrate `/admin/faculty` onto `AdminShell` + `AdminEditorDrawer`:
  - Instant search + `Active / Academy Heads / General / Archived` filter chips (persisted), SWR list cache, auto-saved faculty drafts, 1-tap Archive/Restore, and **direct phone camera-roll photo upload via Cloudinary** (`POST /api/admin/sign-upload`).
- [x] Migrate `/admin/categories` onto `AdminShell` + `AdminEditorDrawer` with persisted filters, SWR list cache, 1-tap Archive/Restore, and auto-saved drafts.
