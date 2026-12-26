# Request a Tutor (`/request-tutor`) Overhaul Plan

> **Status:** Completed ✅ (Option S1 — Firestore + `/portal/admin/requests` Inbox)  
> **Goal:** Upgrade `/request-tutor` with comboboxes, smart Adult Learner / Course Application defaults, Self auto-fill, a real Submit flow with optional WhatsApp follow-up, and high-contrast polish.

## Summary
1. **Comboboxes:** Upgrade **Grade / Level**, **Curriculum / Track**, and **Country** to `<SearchableSelect />`.
2. **Adult Learner & Course Application:** Rename `Curriculum / Board` → `Curriculum / Track`, add `Course Application`, auto-select & mark not required when `Adult Learner` (or course inquiry) is chosen, and omit board text when not applicable.
3. **Self Auto-Fill:** Picking `Self (Adult)` auto-fills Contact Name from Step 1's Student Name (and defaults to `Self (Adult)` when `Adult Learner` is chosen in Step 1).
4. **Real Submit + Faster WhatsApp Option:** Replace Step 3's multi-channel buttons with one **`Submit Request →`** backed by `POST /api/tutor-requests` (Firestore `tutor_requests`), followed by a confirmation screen featuring **"For a faster response, send via WhatsApp"**.
5. **Contrast & Mobile Cleanup:** Align Light/Dark contrast with `/leave-review` and hide the sidebar on mobile.
