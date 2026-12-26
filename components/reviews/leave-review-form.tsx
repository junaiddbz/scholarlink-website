"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  ShieldCheck,
  Star,
  Upload,
  Video,
  X,
  Youtube,
} from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import {
  abbreviateName,
  compressImageIfNeeded,
  GOOGLE_REVIEW_URL,
  isGoogleUser,
  isYouTubeUrl,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  SearchableSelect,
  StarPicker,
  type SearchableOption,
} from "@/components/reviews/review-form-helpers";
import { uploadToCloudinary } from "@/lib/cloudinary-client";
import { clientAuth, isFirebaseClientConfigured } from "@/lib/firebase-client";
import { signInWithGooglePopup } from "@/lib/firebase-google-auth";
import { useCatalogData } from "@/hooks/use-catalog-data";
import { useTutorsData } from "@/hooks/use-tutors-data";
import {
  detectLocationFromTimezone,
  WORLD_COUNTRIES,
} from "@/lib/countries";
import { inferProgramType } from "@/lib/programs";
import { getTutorName, getTutorRole } from "@/lib/tutors";
import type { ReviewMediaType } from "@/lib/reviews";

type MediaMode = "none" | "upload" | "youtube";

export function LeaveReviewForm() {
  const searchParams = useSearchParams();
  const initialCourseParam = searchParams.get("courseId") || "";
  const initialTeacherParam = searchParams.get("teacherId") || "";
  const inviteParam = searchParams.get("invite")?.trim() || "";

  const { programs: courses, categories } = useCatalogData();
  const { leadTutors, subjectTutors } = useTutorsData();

  const allTutors = useMemo(
    () => [...leadTutors, ...subjectTutors],
    [leadTutors, subjectTutors]
  );

  const [inviteStatus, setInviteStatus] = useState<"none" | "checking" | "valid" | "invalid">(
    inviteParam ? "checking" : "none"
  );
  const [lockedInvite, setLockedInvite] = useState<{
    courseId: string | null;
    courseTitle: string | null;
    teacherId: string | null;
    teacherName: string | null;
    expectedRole: "Parent" | "Student" | null;
  } | null>(null);
  const [inviteNoteMessage, setInviteNoteMessage] = useState("");

  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const [authorRole, setAuthorRole] = useState<"Parent" | "Student">("Parent");
  const [authorName, setAuthorName] = useState("");
  const [showEmailPublicly, setShowEmailPublicly] = useState(true);
  const [countryChoice, setCountryChoice] = useState("");
  const [city, setCity] = useState("");
  const [courseChoice, setCourseChoice] = useState(initialCourseParam);
  const [teacherChoice, setTeacherChoice] = useState(initialTeacherParam);
  const [courseRating, setCourseRating] = useState<number>(5);
  const [teacherRating, setTeacherRating] = useState<number>(5);
  const [content, setContent] = useState("");
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");

  const [mediaMode, setMediaMode] = useState<MediaMode>("none");
  const [mediaType, setMediaType] = useState<ReviewMediaType>("none");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaStoragePath, setMediaStoragePath] = useState<string | null>(null);
  const [youtubeInput, setYoutubeInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submittedSummary, setSubmittedSummary] = useState<{
    courseTitle: string;
    teacherName: string | null;
    courseRating: number;
    teacherRating: number | null;
    content: string;
  } | null>(null);
  const [copiedForGoogle, setCopiedForGoogle] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const signedInDuringVisitRef = useRef(false);
  const hasSubmittedRef = useRef(false);

  // Smoothly scroll back to the top of the card when the confirmation screen appears
  useEffect(() => {
    if (!submittedSummary) {
      return;
    }
    const frameId = window.requestAnimationFrame(() => {
      if (formCardRef.current) {
        formCardRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [submittedSummary]);

  // If the reviewer signed in specifically on this page and finished submitting,
  // clear their Google session when they leave /leave-review (without interrupting
  // tab switches, "Review Another Course", or pre-existing Tutor Portal logins).
  useEffect(() => {
    return () => {
      if (
        signedInDuringVisitRef.current &&
        hasSubmittedRef.current &&
        clientAuth
      ) {
        void signOut(clientAuth).catch(() => {
          // Ignore sign-out errors during navigation
        });
      }
    };
  }, []);

  useEffect(() => {
    if (!clientAuth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(clientAuth, (currentUser) => {
      if (isGoogleUser(currentUser)) {
        setUser(currentUser);
        setAuthorName((prev) => prev || currentUser.displayName || "");
      } else {
        setUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Auto-prefill country (and city when available from hosting headers or city-state timezone)
  useEffect(() => {
    let cancelled = false;
    const fromTz = detectLocationFromTimezone();
    if (fromTz.country) {
      setCountryChoice((prev) => prev || fromTz.country || "");
    }
    if (fromTz.city) {
      setCity((prev) => prev || fromTz.city || "");
    }

    fetch("/api/geo", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((geo: { country?: string | null; city?: string | null } | null) => {
        if (cancelled || !geo) return;
        if (geo.country) {
          setCountryChoice((prev) => prev || geo.country || "");
        }
        if (geo.city) {
          setCity((prev) => prev || geo.city || "");
        }
      })
      .catch(() => {
        // Ignore geo header lookup errors; timezone fallback already ran
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Validate optional private family invite token & prefill course/teacher/role
  useEffect(() => {
    if (!inviteParam) {
      return;
    }

    let cancelled = false;
    setInviteStatus("checking");

    fetch(`/api/reviews/invite?token=${encodeURIComponent(inviteParam)}`, {
      cache: "no-store",
    })
      .then((res) => res.json())
      .then(
        (json: {
          valid?: boolean;
          reason?: string;
          data?: {
            courseId?: string | null;
            courseTitle?: string | null;
            teacherId?: string | null;
            teacherName?: string | null;
            expectedRole?: "Parent" | "Student" | null;
          };
        }) => {
          if (cancelled) {
            return;
          }
          if (json.valid && json.data) {
            setInviteStatus("valid");
            setLockedInvite({
              courseId: json.data.courseId ?? null,
              courseTitle: json.data.courseTitle ?? null,
              teacherId: json.data.teacherId ?? null,
              teacherName: json.data.teacherName ?? null,
              expectedRole: json.data.expectedRole ?? null,
            });
            if (json.data.expectedRole) {
              setAuthorRole(json.data.expectedRole);
            }
            if (json.data.courseId) {
              setCourseChoice(json.data.courseId);
            }
            if (json.data.teacherId) {
              setTeacherChoice(json.data.teacherId);
            }
          } else {
            setInviteStatus("invalid");
            setInviteNoteMessage(
              json.reason === "used"
                ? "This private invite link has already been used. You can still submit a Google-verified review below."
                : "This invite link has expired or is invalid. You can still submit a Google-verified review below."
            );
          }
        }
      )
      .catch(() => {
        if (!cancelled) {
          setInviteStatus("invalid");
          setInviteNoteMessage("Could not verify invite link. You can still submit a review below.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [inviteParam]);

  const selectedCourseObj = useMemo(
    () => courses.find((item) => item.id === courseChoice) ?? null,
    [courseChoice, courses]
  );

  const selectedTeacherObj = useMemo(
    () => allTutors.find((item) => item.id === teacherChoice) ?? null,
    [allTutors, teacherChoice]
  );

  const courseOptions = useMemo<SearchableOption[]>(() => {
    const categoryTitleById = new Map(
      categories.map((cat) => [cat.id, cat.title])
    );
    return courses.map((course) => {
      const programType = inferProgramType(course);
      const subtitle =
        programType === "tutoring"
          ? "Academic Tutoring"
          : categoryTitleById.get(course.category) || "Course";
      return {
        value: course.id,
        label: course.title,
        subtitle,
      };
    });
  }, [categories, courses]);

  const teacherOptions = useMemo<SearchableOption[]>(
    () =>
      allTutors.map((member) => ({
        value: member.id,
        label: getTutorName(member),
        subtitle: getTutorRole(member),
      })),
    [allTutors]
  );

  const countryOptions = useMemo<SearchableOption[]>(
    () =>
      WORLD_COUNTRIES.map((item) => ({
        value: item.name,
        label: item.name,
        subtitle: item.alias,
      })),
    []
  );

  const resolvedCourseTitle =
    lockedInvite?.courseTitle || selectedCourseObj?.title || "";

  const resolvedTeacherName =
    lockedInvite?.teacherName ||
    (selectedTeacherObj ? getTutorName(selectedTeacherObj) : null);

  const resolvedCountry = countryChoice.trim();

  const resolvedLocation = resolvedCountry
    ? city.trim()
      ? `${city.trim()}, ${resolvedCountry}`
      : resolvedCountry
    : "";

  const isRoleLocked = Boolean(lockedInvite?.expectedRole);
  const isCourseLocked = Boolean(lockedInvite?.courseId || lockedInvite?.courseTitle);
  const isTeacherLocked = Boolean(lockedInvite?.teacherId || lockedInvite?.teacherName);

  const handleGoogleSignIn = async () => {
    setAuthError("");
    setSigningIn(true);

    const result = await signInWithGooglePopup({ reportCancelled: true });
    if (result.user) {
      signedInDuringVisitRef.current = true;
      setUser(result.user);
      setAuthorName((prev) => prev || result.user?.displayName || "");
    } else if (result.error) {
      setAuthError(result.error);
    }

    setSigningIn(false);
  };

  const handleSignOut = async () => {
    if (!clientAuth) {
      return;
    }
    await signOut(clientAuth);
    setUser(null);
    setSubmittedSummary(null);
  };

  const clearUploadedMedia = () => {
    setMediaType("none");
    setMediaUrl("");
    setMediaStoragePath(null);
    setUploadError("");
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = event.target.files?.[0];
    if (!rawFile || !user) {
      return;
    }

    setUploadError("");

    const isImage = rawFile.type.startsWith("image/");
    const isVideo = rawFile.type.startsWith("video/");

    if (!isImage && !isVideo) {
      setUploadError("Please choose a JPG, PNG, WebP photo or an MP4, WebM, MOV video.");
      return;
    }

    if (isImage && rawFile.size > MAX_PHOTO_BYTES) {
      setUploadError("Photo is too large. Please pick an image under 5 MB.");
      return;
    }

    if (isVideo && rawFile.size > MAX_VIDEO_BYTES) {
      setUploadError(
        "Video is over 30 MB. For longer clips, switch to the YouTube Link tab instead."
      );
      return;
    }

    setUploading(true);
    setUploadProgress(5);

    try {
      const fileToUpload = isImage ? await compressImageIfNeeded(rawFile) : rawFile;
      const token = await user.getIdToken();

      const signRes = await fetch("/api/reviews/sign-upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ resourceType: isVideo ? "video" : "image" }),
      });

      const signJson = (await signRes.json()) as {
        ok?: boolean;
        error?: string;
        data?: {
          uploadUrl: string;
          apiKey: string;
          timestamp: number;
          folder: string;
          signature: string;
        };
      };

      if (!signRes.ok || !signJson.data) {
        throw new Error(signJson.error || "Could not start media upload.");
      }

      const uploaded = await uploadToCloudinary(fileToUpload, signJson.data, {
        onProgress: setUploadProgress,
      });

      setUploadProgress(100);
      setMediaType(isVideo ? "video" : "photo");
      setMediaUrl(uploaded.secureUrl);
      setMediaStoragePath(uploaded.publicId);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
      clearUploadedMedia();
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      return;
    }

    const nextErrors: Record<string, string> = {};

    if (authorName.trim().length < 2) {
      nextErrors.authorName = "Please enter your display name (at least 2 characters).";
    }
    if (!resolvedCountry) {
      nextErrors.location = "Please select your country from the suggestions.";
    }
    if (!isCourseLocked && !selectedCourseObj) {
      nextErrors.course = "Please select a course or program from the suggestions.";
    } else if (!resolvedCourseTitle || resolvedCourseTitle.length < 2) {
      nextErrors.course = "Please select a course or program from the suggestions.";
    }
    if (!isTeacherLocked && !selectedTeacherObj) {
      nextErrors.teacher = "Please select a teacher / tutor from the suggestions.";
    } else if (!resolvedTeacherName) {
      nextErrors.teacher = "Please select a teacher / tutor from the suggestions.";
    }
    if (courseRating < 1 || courseRating > 5) {
      nextErrors.courseRating = "Please select a program rating.";
    }
    if (teacherRating < 1 || teacherRating > 5) {
      nextErrors.teacherRating = "Please select a teacher rating.";
    }
    if (content.trim().length < 20) {
      nextErrors.content = "Please write at least 20 characters so your feedback is helpful.";
    }
    if (mediaMode === "youtube" && youtubeInput.trim() && !isYouTubeUrl(youtubeInput)) {
      nextErrors.youtube = "Please enter a valid YouTube or YouTube Shorts link.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitError("");
    setSubmitting(true);

    const finalMediaType: ReviewMediaType =
      mediaMode === "youtube" && youtubeInput.trim()
        ? "video"
        : mediaMode === "upload" && mediaUrl
        ? mediaType
        : "none";

    const finalMediaUrl =
      mediaMode === "youtube" && youtubeInput.trim()
        ? youtubeInput.trim()
        : mediaMode === "upload" && mediaUrl
        ? mediaUrl
        : null;

    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/reviews/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          authorName: authorName.trim(),
          authorRole,
          showEmailPublicly,
          location: resolvedLocation,
          inviteToken: inviteStatus === "valid" ? inviteParam : null,
          courseId: lockedInvite?.courseId ?? selectedCourseObj?.id ?? null,
          courseTitle: resolvedCourseTitle,
          teacherId: lockedInvite?.teacherId ?? selectedTeacherObj?.id ?? null,
          teacherName: resolvedTeacherName,
          rating: courseRating,
          teacherRating,
          content: content.trim(),
          mediaType: finalMediaType,
          mediaUrl: finalMediaUrl,
          mediaStoragePath: mediaMode === "upload" ? mediaStoragePath : null,
          website: websiteHoneypot,
        }),
      });

      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        throw new Error(json.error || "Could not submit your review.");
      }

      hasSubmittedRef.current = true;
      setSubmittedSummary({
        courseTitle: resolvedCourseTitle,
        teacherName: resolvedTeacherName,
        courseRating,
        teacherRating: resolvedTeacherName ? teacherRating : null,
        content: content.trim(),
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForAnother = () => {
    hasSubmittedRef.current = false;
    setSubmittedSummary(null);
    setCourseChoice("");
    setTeacherChoice("");
    setCourseRating(5);
    setTeacherRating(5);
    setContent("");
    setMediaMode("none");
    setYoutubeInput("");
    clearUploadedMedia();
    setFieldErrors({});
    setSubmitError("");
  };

  const handleCopyAndOpenGoogle = async () => {
    if (!submittedSummary || !GOOGLE_REVIEW_URL) {
      return;
    }
    try {
      await navigator.clipboard.writeText(submittedSummary.content);
      setCopiedForGoogle(true);
      window.setTimeout(() => setCopiedForGoogle(false), 3000);
    } catch {
      // Clipboard may be blocked
    }
    window.open(GOOGLE_REVIEW_URL, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <PageBanner
        breadcrumbLabel="Leave a Review"
        eyebrow="Verified Feedback"
        title="Share Your Scholarlink Experience"
        description="Rate your course and tutor in under a minute. Sign in with Google so every published review reflects a real family."
      />

      <section className="bg-[#e9eff6] py-6 dark:bg-black sm:py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Main Form Card */}
            <div ref={formCardRef} className="scroll-mt-24 lg:col-span-8">
              <div className="rounded-xl border border-slate-300/90 bg-white p-4 shadow-[0_14px_34px_-18px_rgba(0,40,85,0.2)] dark:border-white/15 dark:bg-[#111115] dark:shadow-none sm:rounded-2xl sm:p-8">
                {/* Private Family Invite Banner */}
                {inviteStatus === "valid" ? (
                  <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="font-extrabold">Private Review Invitation</p>
                      <p className="mt-0.5 text-emerald-800/90 dark:text-emerald-200/80">
                        Your course details are pre-filled by Scholarlink. Just tap your stars and share your feedback!
                      </p>
                    </div>
                  </div>
                ) : inviteStatus === "invalid" && inviteNoteMessage ? (
                  <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                    {inviteNoteMessage}
                  </div>
                ) : null}

                {/* Loading Auth */}
                {authLoading ? (
                  <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500 dark:text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Checking Google sign-in...</span>
                  </div>
                ) : !user ? (
                  /* Step 1: Google Sign-In Gate */
                  <div className="py-4 text-center sm:py-8">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary dark:bg-accent/15 dark:text-accent">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <h2 className="mt-4 font-display text-xl font-extrabold text-primary dark:text-white sm:text-2xl">
                      Sign In With Google To Review
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                      We use one-tap Google verification to keep reviews authentic and spam-free.
                      Your email address stays private and is never published.
                    </p>

                    {!isFirebaseClientConfigured ? (
                      <p className="mx-auto mt-5 max-w-md rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                        Firebase authentication is not configured in this environment yet.
                      </p>
                    ) : (
                      <GoogleSignInButton
                        variant="outline"
                        loading={signingIn}
                        loadingLabel="Opening Google..."
                        onClick={() => void handleGoogleSignIn()}
                        className="mt-6"
                      />
                    )}

                    {authError ? (
                      <p className="mx-auto mt-4 max-w-md text-xs font-semibold text-red-600 dark:text-red-400">
                        {authError}
                      </p>
                    ) : null}
                  </div>
                ) : submittedSummary ? (
                  /* Confirmation View */
                  <div className="space-y-6 py-2">
                    {/* Centered Success Header */}
                    <div className="text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-700 ring-4 ring-emerald-600/10 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/10">
                        <CheckCircle2 className="h-6 w-6" />
                      </div>
                      <h2 className="mt-4 font-display text-xl font-extrabold tracking-tight text-primary dark:text-white sm:text-2xl">
                        Thank You! Review Submitted
                      </h2>
                      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                        Your review will be published soon. Thank you for taking a moment to share
                        your feedback.
                      </p>
                    </div>

                    {/* High-Contrast Review Receipt Card */}
                    <div className="rounded-2xl border border-slate-300/85 bg-[#f4f7fb] p-4 dark:border-white/15 dark:bg-[#18181f] sm:p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-extrabold text-primary dark:text-white sm:text-base">
                            {submittedSummary.courseTitle}
                          </p>
                          {submittedSummary.teacherName ? (
                            <p className="mt-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                              Mentor:{" "}
                              <span className="text-primary dark:text-slate-100">
                                {submittedSummary.teacherName}
                              </span>
                            </p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/90 bg-white px-2.5 py-1 text-[11px] font-bold text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-100">
                            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                            <span>Program {submittedSummary.courseRating}/5</span>
                          </span>
                          {submittedSummary.teacherRating ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/90 bg-white px-2.5 py-1 text-[11px] font-bold text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-100">
                              <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                              <span>Tutor {submittedSummary.teacherRating}/5</span>
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <blockquote className="mt-3.5 border-l-2 border-accent pl-3.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                        &ldquo;{submittedSummary.content}&rdquo;
                      </blockquote>
                    </div>

                    {GOOGLE_REVIEW_URL ? (
                      <div className="rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 dark:border-accent/30 dark:bg-accent/10 sm:p-5">
                        <p className="text-xs font-extrabold text-primary dark:text-white sm:text-sm">
                          Want to also help us on Google Search?
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          Click below to copy your text automatically and open our Google Reviews page.
                        </p>
                        <button
                          type="button"
                          onClick={handleCopyAndOpenGoogle}
                          className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-full bg-accent px-5 text-xs font-extrabold text-primary transition hover:bg-accent-light"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>
                            {copiedForGoogle
                              ? "Copied! Opening Google..."
                              : "Copy Review & Post on Google"}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : null}

                    {/* Balanced 2-Column Action Buttons */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <Link
                        href="/reviews"
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
                      >
                        <span>View Published Reviews</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={resetForAnother}
                        className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full border border-slate-300 bg-white px-5 text-xs font-extrabold text-primary transition hover:border-primary hover:bg-slate-50 dark:border-white/20 dark:bg-white/5 dark:text-slate-100 dark:hover:border-accent dark:hover:text-accent"
                      >
                        Review Another Program
                      </button>
                    </div>

                    {/* Subtle Account Utility Row */}
                    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-slate-200/90 pt-4 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
                      <span className="truncate">
                        Signed in as{" "}
                        <strong className="font-semibold text-slate-700 dark:text-slate-200">
                          {user.email}
                        </strong>
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="inline-flex items-center gap-1 font-bold text-primary transition hover:underline dark:text-accent"
                      >
                        <LogOut className="h-3 w-3" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Signed-In Review Form */
                  <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                    {/* Verified User Banner + Public Email Opt-Out */}
                    <div className="rounded-xl border border-emerald-300/70 bg-[#f4f7fb] px-4 py-3.5 dark:border-white/15 dark:bg-[#18181f]">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600/15 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                            {(user.displayName || user.email || "G")[0].toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-primary dark:text-white">
                              {user.displayName || "Google User"}{" "}
                              <span className="ml-1 inline-flex items-center rounded-full bg-emerald-600/15 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                                Verified
                              </span>
                            </p>
                            <p className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">
                              {user.email}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:text-accent"
                        >
                          <LogOut className="h-3 w-3" />
                          <span>Switch</span>
                        </button>
                      </div>

                      <label className="mt-3 flex cursor-pointer items-start gap-2 border-t border-slate-300/70 pt-2.5 text-xs font-medium text-slate-700 dark:border-white/10 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={showEmailPublicly}
                          onChange={(e) => setShowEmailPublicly(e.target.checked)}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-primary"
                        />
                        <span>
                          Show my verified email publicly on my review{" "}
                          <span className="text-slate-500 dark:text-slate-400">
                            (uncheck to keep it private for admin verification only)
                          </span>
                        </span>
                      </label>
                    </div>

                    {/* Honeypot field */}
                    <input
                      type="text"
                      name="website"
                      value={websiteHoneypot}
                      onChange={(e) => setWebsiteHoneypot(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="hidden"
                    />

                    {/* Role + Display Name */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200">
                          I am a *
                        </span>
                        {isRoleLocked ? (
                          <div className="flex min-h-[44px] items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                            <span>{authorRole}</span>
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                              <Lock className="h-3 w-3" />
                              Verified
                            </span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            {(["Parent", "Student"] as const).map((role) => (
                              <button
                                key={role}
                                type="button"
                                onClick={() => setAuthorRole(role)}
                                className={`min-h-[44px] rounded-full border px-4 py-2 text-xs font-bold transition ${
                                  authorRole === role
                                    ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                                    : "border-slate-300 bg-white text-primary hover:border-primary/60 dark:border-white/15 dark:bg-[#09090b] dark:text-slate-200"
                                }`}
                              >
                                {role}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <label
                            htmlFor="review-author-name"
                            className="text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                          >
                            Display Name *
                          </label>
                          {user.displayName && user.displayName.includes(" ") ? (
                            <button
                              type="button"
                              onClick={() => setAuthorName(abbreviateName(user.displayName || ""))}
                              className="text-[11px] font-bold text-primary underline-offset-2 hover:underline dark:text-accent"
                            >
                              Use initials
                            </button>
                          ) : null}
                        </div>
                        <input
                          id="review-author-name"
                          type="text"
                          maxLength={60}
                          value={authorName}
                          onChange={(e) => {
                            setAuthorName(e.target.value);
                            setFieldErrors((prev) => ({ ...prev, authorName: "" }));
                          }}
                          placeholder="e.g., Ayesha R."
                          className={`form-field w-full ${
                            fieldErrors.authorName
                              ? "border-red-500 ring-1 ring-red-500/35 dark:border-red-400"
                              : ""
                          }`}
                        />
                        {fieldErrors.authorName ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {fieldErrors.authorName}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* Required Searchable Country + Optional City Location Row */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="review-country"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Country *
                        </label>
                        <SearchableSelect
                          id="review-country"
                          options={countryOptions}
                          value={countryChoice}
                          onChange={(nextValue) => {
                            setCountryChoice(nextValue);
                            setFieldErrors((prev) => ({ ...prev, location: "" }));
                          }}
                          placeholder="Type to search & select country..."
                          emptyMessage="No matching country found. Pick from the list."
                          hasError={Boolean(fieldErrors.location)}
                        />

                        {fieldErrors.location ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {fieldErrors.location}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="review-city"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          City <span className="font-semibold normal-case text-slate-500 dark:text-slate-400">(Optional)</span>
                        </label>
                        <div className="relative">
                          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                          <input
                            id="review-city"
                            type="text"
                            maxLength={35}
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="e.g., Dubai, London, Lahore"
                            className="form-field w-full pl-10"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Course + Required Teacher Selectors (Locked when pre-bound by admin invite) */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="review-course"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Course / Program *
                        </label>
                        {isCourseLocked ? (
                          <div className="flex min-h-[46px] items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                            <span className="truncate">{resolvedCourseTitle}</span>
                            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                              <Lock className="h-3 w-3" />
                              Verified
                            </span>
                          </div>
                        ) : (
                          <SearchableSelect
                            id="review-course"
                            options={courseOptions}
                            value={courseChoice}
                            onChange={(nextValue) => {
                              setCourseChoice(nextValue);
                              setFieldErrors((prev) => ({ ...prev, course: "" }));
                            }}
                            placeholder="Type to search & select a course..."
                            emptyMessage="No matching courses found. Pick from the list."
                            hasError={Boolean(fieldErrors.course)}
                          />
                        )}

                        {fieldErrors.course ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {fieldErrors.course}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="review-teacher"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Teacher / Tutor *
                        </label>
                        {isTeacherLocked ? (
                          <div className="flex min-h-[46px] items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                            <span className="truncate">{resolvedTeacherName}</span>
                            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                              <Lock className="h-3 w-3" />
                              Verified
                            </span>
                          </div>
                        ) : (
                          <SearchableSelect
                            id="review-teacher"
                            options={teacherOptions}
                            value={teacherChoice}
                            onChange={(nextValue) => {
                              setTeacherChoice(nextValue);
                              setFieldErrors((prev) => ({
                                ...prev,
                                teacher: "",
                                teacherRating: "",
                              }));
                            }}
                            placeholder="Type to search & select a tutor..."
                            emptyMessage="No matching tutors found. Pick from the list."
                            hasError={Boolean(fieldErrors.teacher)}
                          />
                        )}
                        {fieldErrors.teacher ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {fieldErrors.teacher}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* Dual Star Ratings (Both Required) */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <StarPicker
                        label="Program Rating"
                        required
                        value={courseRating}
                        onChange={(val) => {
                          setCourseRating(val);
                          setFieldErrors((prev) => ({ ...prev, courseRating: "" }));
                        }}
                        error={fieldErrors.courseRating}
                      />

                      <StarPicker
                        label={
                          resolvedTeacherName
                            ? `Tutor Rating (${resolvedTeacherName})`
                            : "Tutor Rating"
                        }
                        required
                        value={teacherRating}
                        onChange={(val) => {
                          setTeacherRating(val);
                          setFieldErrors((prev) => ({ ...prev, teacherRating: "" }));
                        }}
                        error={fieldErrors.teacherRating}
                      />
                    </div>

                    {/* Written Feedback */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor="review-content"
                          className="text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Your Review *
                        </label>
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          {content.trim().length} / 800
                        </span>
                      </div>
                      <textarea
                        id="review-content"
                        rows={4}
                        maxLength={800}
                        value={content}
                        onChange={(e) => {
                          setContent(e.target.value);
                          setFieldErrors((prev) => ({ ...prev, content: "" }));
                        }}
                        placeholder="Share what improved, how the classes were structured, and how your tutor supported the student..."
                        className={`form-field w-full ${
                          fieldErrors.content
                            ? "border-red-500 ring-1 ring-red-500/35 dark:border-red-400"
                            : ""
                        }`}
                      />
                      {fieldErrors.content ? (
                        <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                          {fieldErrors.content}
                        </p>
                      ) : null}
                    </div>

                    {/* Optional Photo / Video / YouTube Attachment */}
                    <div className="rounded-xl border border-slate-300/85 bg-[#f4f7fb] p-4 dark:border-white/15 dark:bg-[#18181f]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200">
                          Attach Photo or Video (Optional)
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { id: "none", label: "None" },
                              { id: "upload", label: "Upload File" },
                              { id: "youtube", label: "YouTube Link" },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                setMediaMode(tab.id);
                                setUploadError("");
                                setFieldErrors((prev) => ({ ...prev, youtube: "" }));
                              }}
                              className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                                mediaMode === tab.id
                                  ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                                  : "border-slate-300 bg-white text-primary hover:border-primary/60 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {mediaMode === "upload" ? (
                        <div className="mt-3.5">
                          {!mediaUrl ? (
                            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center transition hover:border-primary/50 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:hover:border-accent/50">
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                                onChange={handleFileSelected}
                                disabled={uploading}
                                className="hidden"
                              />
                              {uploading ? (
                                <>
                                  <Loader2 className="h-6 w-6 animate-spin text-primary dark:text-accent" />
                                  <p className="mt-2 text-xs font-bold text-primary dark:text-white">
                                    Uploading media... {uploadProgress}%
                                  </p>
                                  <div className="mt-2 h-1.5 w-44 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                                    <div
                                      className="h-full rounded-full bg-accent transition-all duration-200"
                                      style={{ width: `${uploadProgress}%` }}
                                    />
                                  </div>
                                </>
                              ) : (
                                <>
                                  <Upload className="h-6 w-6 text-primary dark:text-accent" />
                                  <p className="mt-2 text-xs font-bold text-primary dark:text-white">
                                    Click to choose a photo or short video
                                  </p>
                                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                    Photos up to 5 MB (JPG/PNG/WebP) • Videos up to 30 MB (MP4/MOV/WebM)
                                  </p>
                                </>
                              )}
                            </label>
                          ) : (
                            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
                              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-white/5">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-white">
                                  {mediaType === "video" ? (
                                    <Video className="h-3.5 w-3.5 text-accent" />
                                  ) : (
                                    <ImageIcon className="h-3.5 w-3.5 text-accent" />
                                  )}
                                  <span>
                                    {mediaType === "video" ? "Video Attached" : "Photo Attached"}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={clearUploadedMedia}
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                                >
                                  <X className="h-3 w-3" />
                                  <span>Remove</span>
                                </button>
                              </div>
                              {mediaType === "video" ? (
                                <video
                                  src={mediaUrl}
                                  controls
                                  className="max-h-60 w-full bg-black"
                                />
                              ) : (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={mediaUrl}
                                  alt="Uploaded review preview"
                                  className="max-h-60 w-full object-contain bg-black/5"
                                />
                              )}
                            </div>
                          )}

                          {uploadError ? (
                            <p className="mt-2 text-xs font-semibold text-red-600 dark:text-red-400">
                              {uploadError}
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      {mediaMode === "youtube" ? (
                        <div className="mt-3.5">
                          <div className="relative">
                            <Youtube className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                            <input
                              type="url"
                              value={youtubeInput}
                              onChange={(e) => {
                                setYoutubeInput(e.target.value);
                                setFieldErrors((prev) => ({ ...prev, youtube: "" }));
                              }}
                              placeholder="https://youtu.be/... or https://youtube.com/shorts/..."
                              className="form-field w-full pl-10"
                            />
                          </div>
                          {fieldErrors.youtube ? (
                            <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                              {fieldErrors.youtube}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {submitError ? (
                      <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                        {submitError}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Your review will be published soon.
                      </p>
                      <button
                        type="submit"
                        disabled={submitting || uploading}
                        className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-primary-light disabled:opacity-60 dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Submitting...</span>
                          </>
                        ) : (
                          <>
                            <span>Submit Verified Review</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>

            {/* Trust & Guidelines Sidebar (Desktop only — keeps mobile form clean & focused) */}
            <aside className="hidden space-y-4 lg:sticky lg:top-28 lg:col-span-4 lg:block lg:space-y-5">
              <div className="rounded-xl border border-slate-300/90 bg-white p-4 shadow-[0_12px_30px_-18px_rgba(0,40,85,0.18)] dark:border-white/15 dark:bg-[#111115] dark:shadow-none sm:rounded-2xl sm:p-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-dark dark:text-accent">
                  Review Guidelines
                </p>
                <ul className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      <strong className="text-primary dark:text-white">Google-verified only:</strong>{" "}
                      Your Google email stays private unless you choose to show it publicly.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Star className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <span>
                      <strong className="text-primary dark:text-white">Rate both course &amp; mentor:</strong>{" "}
                      Select your course and tutor so families can see verified ratings for each mentor.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Video className="mt-0.5 h-4 w-4 shrink-0 text-primary dark:text-accent" />
                    <span>
                      <strong className="text-primary dark:text-white">Optional photo or clip:</strong>{" "}
                      Attach a progress photo, short video, or YouTube testimonial if you like.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-slate-300/90 bg-white p-5 shadow-[0_12px_30px_-18px_rgba(0,40,85,0.18)] dark:border-white/15 dark:bg-[#111115] dark:shadow-none sm:rounded-2xl">
                <p className="text-xs font-bold text-primary dark:text-white">
                  Want to read family reviews first?
                </p>
                <Link
                  href="/reviews"
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-[#f4f7fb] px-4 py-2.5 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary hover:text-white dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-accent/50 dark:hover:text-accent"
                >
                  <span>Browse Published Reviews</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
