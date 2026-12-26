# Scholarlink Reviews System Plan (`REVIEWS_PLAN.md`)

> **Status:** Approved Plan — decisions locked in below. Ready to start **Chunk R1**.

---

## 1. Goal

Allow real **parents and students** to submit verified reviews for both **Courses** and **Teachers/Tutors** on Scholarlink, prevent spam/fake submissions, let admins approve before publishing, and maximize Google Search trust and SEO.

---

## 2. Comparing Verification & Review Platform Options

| Approach | Cost | Course + Teacher Tagging | Spam & Authenticity | SEO / Google Trust | Tradeoffs |
| --- | --- | --- | --- | --- | --- |
| **A. Sign in with Google (Firebase Auth) + Admin Moderation** *(Recommended)* | **\$0 / mo** (already in your Firebase project) | **Full** — live Course & Teacher dropdowns from Firestore | **High** — tied to real Google `uid` + verified email; 1 review per course/teacher per account; admin approves before live | Strong on-site trust + structured `Review` / `AggregateRating` schema | 1 extra tap ("Continue with Google"), though most parents/students are already signed into Google on phone/Chrome |
| **B. No-Login Public Form + Admin Moderation** | **\$0 / mo** | **Full** — live Course & Teacher dropdowns | **Medium** — relies on honeypot, rate limits, and optional manual verification contact | On-site only | Zero login friction, slightly easier for bots/non-students to submit to pending queue |
| **C. Google Business Profile (Direct Google Reviews)** | **\$0 / mo** | **None** — academy-wide only (no course/teacher dropdowns) | **Highest** — verified by Google | **Best for Google Search Knowledge Panel stars** | Cannot filter by Course or Teacher on your site; Places API only returns 5 reviews unless using paid widget (\$10–\$20/mo) |
| **D. Trustpilot / Senja / Third-Party SaaS** | Free badge only; widgets/API **\$29–\$250+/mo** | Limited / disconnected from Firestore | High (Trustpilot) | Recognizable brand badge (especially UK/GCC) | Recurring monthly cost; doesn't connect cleanly to your Firestore courses/faculty |

### Recommended Strategy: **Hybrid (Option A + Option C Bridge)**
1. **On-Site Verified Reviews (Firebase Google Sign-In):**
   - Parents & students tap **"Continue with Google"** (1 tap, zero passwords, \$0/mo using your existing Firebase Auth `scholarlink-a7574`).
   - Their verified name & email are captured automatically (email stays private for admin verification only; display name can be shortened like `Ayesha R.` if they prefer privacy).
   - They select **Parent / Student**, **Course**, **Teacher/Tutor**, **Star Rating**, and write their feedback → saved to Firestore with `isPublished: false`.
2. **Post-Submit Google Reviews Bridge (Free SEO Booster):**
   - On the **"Thank you for your review!"** confirmation screen, offer a one-click **"Copy & also share on Google Reviews"** button pointing to your Google Business Profile review link (optional — takes 5 seconds for them and builds your public Google Search star rating at the same time!).

---

## 3. Critical Security Prerequisite (Must Do First!)

Because Scholarlink uses the **same Firebase Authentication project** (`scholarlink-a7574`) for `/admin`, we MUST isolate reviewer accounts from admin accounts before enabling Google Sign-In:

1. **Fail-Closed Admin Allowlist (`lib/admin-auth.ts`):**
   - Currently, if `ADMIN_EMAILS` is empty, `requireAdmin()` skips the email check.
   - **Fix:** Change `requireAdmin()` to **deny access by default** whenever `ADMIN_EMAILS` is empty or does not include the signed-in user's verified email.
2. **Client-Side Admin Guard (`components/admin/admin-guard.tsx`):**
   - Verify admin status via a lightweight `/api/admin/me` check (instead of only checking `onAuthStateChanged` non-null) so a parent/student signed in with Google can never view `/admin` screens.
3. **Separate Public Endpoint (`POST /api/reviews/submit`):**
   - Verifies the reviewer's Firebase Google ID token server-side (`adminAuth.verifyIdToken`).
   - Forces `isPublished: false`, `isFeatured: false`, `source: "submitted"` server-side (cannot be overridden by client payload).
   - Never exposes `reviewerEmail` or `reviewerUid` in public `GET /api/reviews` responses.

---

## 4. Proposed Firestore Schema (`ReviewItem`)

Backward-compatible extension of `ReviewItem` in `lib/reviews.ts`:

```ts
export type ReviewSource = "manual" | "google" | "submitted";

export interface ReviewItem {
  id: string;
  authorName: string;          // e.g. "Ayesha R." (editable display name)
  authorRole: string;          // "Parent" | "Student"
  program: string;             // Course title or track (kept for backward compatibility)
  courseId?: string | null;    // Linked Firestore course ID
  courseTitle?: string | null; // Snapshot of course title
  teacherId?: string | null;   // Linked Firestore faculty ID (optional)
  teacherName?: string | null; // Snapshot of teacher name (optional)
  content: string;
  rating: 1 | 2 | 3 | 4 | 5;   // Overall / Course rating
  teacherRating?: 1 | 2 | 3 | 4 | 5 | null; // Optional separate teacher rating
  source: ReviewSource;
  mediaType: ReviewMediaType;  // Existing field: "none" | "photo" | "video" (100% backward-compatible)
  mediaUrl?: string | null;    // Existing field: hosted photo/video URL OR YouTube link
  mediaStoragePath?: string | null; // Optional internal path so rejecting/deleting cleans up storage
  // Private verification metadata (stripped from public GET /api/reviews)
  reviewerUid?: string | null;
  reviewerEmail?: string | null;
  reviewerPhotoUrl?: string | null;
  isVerifiedGoogle?: boolean;
  isPublished: boolean;        // Always false on public submit until admin approves
  isFeatured: boolean;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string | null;
}
```

---

## 4B. Backward-Compatible Photo & Video Attachments

Your existing `ReviewItem` (`mediaType` + `mediaUrl`) and `ReviewModal` (which already renders photos, `<video controls>`, and YouTube/Shorts embeds) make this **100% backward-compatible** with all existing reviews:

- **How It Works:** Uploaded photos/videos simply populate the existing `mediaType` (`"photo"` / `"video"`) and `mediaUrl` fields, plus an optional `mediaStoragePath` so rejecting or deleting a review automatically deletes the file from storage (zero orphaned files).
- **Safe Limits & Optimization:**
  - **Photos:** JPG / PNG / WebP, max **5 MB** (compressed client-side before upload to keep loads snappy).
  - **Videos:** MP4 / WebM / MOV, max **25–30 MB** (ideal for 30–60s parent/student clips), **plus** an optional **"Or paste a YouTube / Shorts link"** tab for longer videos.
  - **Auth-Gated & Moderated:** Only Google-signed-in reviewers can upload; attached media is previewed by admins in the Pending Queue before ever appearing publicly.
- **Storage Backend Options:**
  - **Firebase Storage** (`scholarlink-a7574.firebasestorage.app`, already in your project): Clean single-vendor setup, 5 GB free quota, requires Firebase Blaze plan enabled.
  - **Cloudinary (Free Tier):** No credit card required, 25 GB/mo free, and automatically transcodes/compresses uploaded phone videos (`.mov` from iPhones!) into fast web-ready MP4 + WebP photos.

---

## 5. Phased Implementation Chunks

### Chunk R1 — Security Hardening, Schema & Submission API ✅
- [x] Harden `lib/admin-auth.ts` (`requireAdmin` fails closed if `ADMIN_EMAILS` is empty) + add `GET /api/admin/me` and update `AdminGuard` so signed-in reviewers cannot open `/admin`.
- [x] Extend `ReviewItem` in `lib/reviews.ts` and `lib/catalog-store.ts` (`courseId`, `courseTitle`, `teacherId`, `teacherName`, `teacherRating`, `source: "submitted"`, `mediaStoragePath`, private `reviewerUid` / `reviewerEmail` stripped from public reads).
- [x] Create `POST /api/reviews/submit` + authenticated media upload endpoint (`POST /api/reviews/sign-upload`) with:
  - Firebase ID token verification (for Google Sign-In)
  - Strict MIME type & file size validation (5 MB photos, 30 MB videos) + auto-cleanup on reject/delete
  - Duplicate check (prevent same user spamming multiple reviews for the same course/teacher)
  - Server-side validation (min/max length, rating 1–5, strip HTML/links)
  - Forced `isPublished: false`, `isFeatured: false`

### Chunk R2 — Public "Leave a Review" Flow (Google Sign-In + Media Attachment) ✅
- [ ] Enable **Google Sign-In** provider in Firebase Console (`scholarlink-a7574` → Authentication → Sign-in method → Google) + add `localhost` and `scholarlinktutors.com` to Authorized Domains *(1-minute Firebase Console toggle by owner)*.
- [x] Build the dedicated `/leave-review` page + `Write a Review` CTA on `/reviews`:
  - Step 1: **Continue with Google** button (shows signed-in user badge + 1-click "Use initials" privacy option)
  - Step 2: Role (`Parent` / `Student`), **Course** dropdown (live from Firestore), **Teacher** dropdown (live from Firestore + *"General / No specific teacher"*), dual interactive star ratings (Course Rating + Teacher Rating), and review textarea with character counter
  - Optional Media Attachment: drag-and-drop **Photo** (max 5 MB, client-side WebP compression) or **Short Video** (max 30 MB) via Cloudinary signed direct upload with progress bar + preview, OR paste a **YouTube / Shorts URL**
  - Step 3: Confirmation state (*"Submitted for review — thank you!"*) + optional **"Copy Review & Post on Google"** button when `NEXT_PUBLIC_GOOGLE_REVIEW_URL` is configured

### Chunk R3 — Admin Moderation Queue (`/admin/reviews`) ✅
- [x] Add **`Pending Approval (N)`**, **`Published (N)`**, and **`All (N)`** filter tabs to `app/admin/reviews/page.tsx` (auto-focusing Pending when new submissions exist).
- [x] Display Course badge, Teacher badge, Dual Star ratings (Course + Teacher), Google-verified indicator, private reviewer email, and inline **Inspect Photo / Video** preview on each submission.
- [x] Add one-click **`Approve & Publish`**, **`Approve & Feature`**, **`Feature / Unfeature`**, **`Unpublish`**, **`Edit`**, and **`Reject & Delete`** (auto-deleting any attached Cloudinary asset) buttons.

### Chunk R4 — Enhanced Public Display (`/reviews`, Cards & Modal) ✅
- [x] Update `ReviewCard` and `ReviewModal` to cleanly display **Course** + **Teacher** tags, separate **Course Rating** + **Teacher Rating** stars, and a subtle **"Verified"** pill for Google-authenticated submissions.
- [x] Add wrapped pill filter chips on `/reviews` (matching `/courses`) to filter by **All**, **Parents**, **Students**, **With Media**, plus **Course** and **Teacher** dropdown filters.
- [ ] *(Optional future step — pairs with deferred Item #7)* Display matching teacher reviews inside `FacultyModal` and matching course reviews inside `CourseModal`.

---

## 6. Approved Decisions

1. **Sign-In Requirement:** **Require "Sign in with Google"** (Firebase Auth — verified email/UID, zero bots, \$0/mo).
2. **Star Ratings:** **Two separate ratings** — **Course Rating** (1–5 stars) and **Teacher Rating** (1–5 stars when a specific teacher is selected).
3. **Where the Form Lives:** **Dedicated `/leave-review` page** (easy to share on WhatsApp like `/request-tutor`), linked from a prominent **`Write a Review`** pill CTA on `/reviews`.
4. **Media Storage Backend:** **Cloudinary Free Tier** (25 GB/mo free, auto-optimizes uploaded photos to WebP and iPhone/Android videos to fast web MP4, with automatic deletion when a review is rejected/deleted).
5. **Google Business Profile Link:** **Optional env var (`NEXT_PUBLIC_GOOGLE_REVIEW_URL`)** — hidden until you set up your free Google Business Profile; automatically enables the bonus *"Copy & Also Share on Google"* button on the Thank You screen once added.
