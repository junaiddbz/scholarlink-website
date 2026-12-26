"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  LogOut,
  Send,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import {
  TutorPortalErrorCard,
  TutorPortalLoadingCard,
  TutorPortalSignInGate,
  TutorPortalSuccessCard,
  TutorPortalUnregisteredCard,
} from "@/components/tutors/tutor-portal-states";
import { TutorPortfolioFields } from "@/components/tutors/tutor-portfolio-fields";
import { compressImageIfNeeded } from "@/components/reviews/review-form-helpers";
import { uploadToCloudinary } from "@/lib/cloudinary-client";
import { clientAuth, isFirebaseClientConfigured } from "@/lib/firebase-client";
import { signInWithGooglePopup } from "@/lib/firebase-google-auth";
import type {
  TutorCustomHighlight,
  TutorCvImage,
  TutorEducationEntry,
  TutorGender,
  TutorMember,
  TutorSubmission,
  TutorTeachingMode,
} from "@/lib/tutors";

type FormState = {
  name: string;
  role: string;
  degree: string;
  gender: TutorGender;
  image: string;
  imagePublicId: string;
  phone: string;
  email: string;
  bio: string;
  expertiseText: string;
  experienceText: string;
  languagesText: string;
  teachingMode: TutorTeachingMode;
  availability: string;
  cvImages: TutorCvImage[];
  introVideoUrl: string;
  curricula: string[];
  teachingHighlightsText: string;
  education: TutorEducationEntry[];
  customHighlights: TutorCustomHighlight[];
  showPhonePublicly: boolean;
  showEmailPublicly: boolean;
  linkedinUrl: string;
  portfolioUrl: string;
  submitterNote: string;
};

const EMPTY_FORM: FormState = {
  name: "",
  role: "",
  degree: "",
  gender: "female",
  image: "",
  imagePublicId: "",
  phone: "",
  email: "",
  bio: "",
  expertiseText: "",
  experienceText: "",
  languagesText: "English, Urdu",
  teachingMode: "Online",
  availability: "",
  cvImages: [],
  introVideoUrl: "",
  curricula: [],
  teachingHighlightsText: "",
  education: [],
  customHighlights: [],
  showPhonePublicly: false,
  showEmailPublicly: false,
  linkedinUrl: "",
  portfolioUrl: "",
  submitterNote: "",
};

function parseCsv(text: string): string[] {
  return text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseLines(text: string): string[] {
  return text
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function formFromTutor(tutor: TutorMember): FormState {
  return {
    name: tutor.name ?? "",
    role: tutor.role ?? "",
    degree: tutor.degree ?? "",
    gender: tutor.gender ?? "female",
    image: tutor.image ?? "",
    imagePublicId: "",
    phone: tutor.phone && tutor.phone.toLowerCase() !== "inquire" ? tutor.phone : "",
    email: tutor.email ?? "",
    bio: tutor.bio ?? "",
    expertiseText: (tutor.expertise ?? []).join(", "),
    experienceText: tutor.experienceYears ? String(tutor.experienceYears) : "",
    languagesText: (tutor.languages ?? []).join(", "),
    teachingMode: tutor.teachingMode ?? "Online",
    availability: tutor.availability ?? "",
    cvImages: tutor.cvImages ?? [],
    introVideoUrl: tutor.introVideoUrl ?? "",
    curricula: tutor.curricula ?? [],
    teachingHighlightsText: (tutor.teachingHighlights ?? []).join("\n"),
    education: tutor.education ?? [],
    customHighlights: tutor.customHighlights ?? [],
    showPhonePublicly: Boolean(tutor.showPhonePublicly),
    showEmailPublicly: Boolean(tutor.showEmailPublicly),
    linkedinUrl: tutor.socialLinks?.linkedin ?? "",
    portfolioUrl: tutor.socialLinks?.portfolio ?? "",
    submitterNote: "",
  };
}

function formatDate(iso?: string | null): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

export function TutorUpdateForm() {
  const [authReady, setAuthReady] = useState(!isFirebaseClientConfigured);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [matchedTutor, setMatchedTutor] = useState<TutorMember | null>(null);
  const [pendingSubmission, setPendingSubmission] = useState<TutorSubmission | null>(null);
  const [unregisteredEmail, setUnregisteredEmail] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    autoApproved: boolean;
    name: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchTutorProfile = useCallback(async (user: User) => {
    setLoadingProfile(true);
    setProfileError(null);
    setUnregisteredEmail(null);
    setMatchedTutor(null);
    setPendingSubmission(null);

    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/tutor-portal", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = (await res.json()) as {
        registered?: boolean;
        email?: string;
        tutor?: TutorMember;
        pendingSubmission?: TutorSubmission | null;
        error?: string;
      };

      if (res.status === 403 || json.registered === false) {
        setUnregisteredEmail(json.email || user.email || "");
        return;
      }

      if (!res.ok || !json.tutor) {
        setProfileError(json.error || "Unable to load your tutor profile.");
        return;
      }

      setMatchedTutor(json.tutor);
      setPendingSubmission(json.pendingSubmission ?? null);
      const nextForm = formFromTutor(json.tutor);
      if (!nextForm.name && user.displayName) {
        nextForm.name = user.displayName;
      }
      setForm(nextForm);
    } catch {
      setProfileError("Network error while verifying your tutor account. Please try again.");
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    if (!clientAuth) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(clientAuth, (user) => {
      const isGoogleProvider = Boolean(
        user?.providerData?.some((p) => p.providerId === "google.com")
      );
      if (user && isGoogleProvider) {
        setGoogleUser(user);
        setAuthReady(true);
        void fetchTutorProfile(user);
      } else {
        setGoogleUser(null);
        setMatchedTutor(null);
        setUnregisteredEmail(null);
        setPendingSubmission(null);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [fetchTutorProfile]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    const result = await signInWithGooglePopup();
    if (result.error) {
      setAuthError(result.error);
    }
    setSigningIn(false);
  };

  const handleSignOut = async () => {
    if (clientAuth) {
      await signOut(clientAuth);
    }
    setMatchedTutor(null);
    setUnregisteredEmail(null);
    setPendingSubmission(null);
    setSubmittedResult(null);
    setForm(EMPTY_FORM);
  };

  const handlePhotoUpload = async (file: File) => {
    setUploadError(null);
    if (!googleUser) {
      setUploadError("Please sign in with Google first.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setUploadError("Please choose a JPG, PNG, or WebP photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Photo must be under 5 MB.");
      return;
    }

    setUploadingPhoto(true);
    try {
      const token = await googleUser.getIdToken();
      const signRes = await fetch("/api/tutor-portal/sign-upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mimeType: file.type,
          fileSize: file.size,
        }),
      });
      const signData = (await signRes.json()) as {
        cloudName?: string;
        apiKey?: string;
        timestamp?: number;
        signature?: string;
        folder?: string;
        error?: string;
      };

      if (!signRes.ok || !signData.cloudName || !signData.signature) {
        throw new Error(signData.error || "Unable to prepare photo upload.");
      }

      const uploaded = await uploadToCloudinary(file, {
        cloudName: signData.cloudName,
        apiKey: signData.apiKey ?? "",
        timestamp: signData.timestamp ?? 0,
        signature: signData.signature,
        folder: signData.folder ?? "scholarlink/tutors",
        resourceType: "image",
      });

      setForm((prev) => ({
        ...prev,
        image: uploaded.secureUrl || prev.image,
        imagePublicId: uploaded.publicId,
      }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Photo upload failed.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCvImageUpload = async (file: File): Promise<TutorCvImage | null> => {
    if (!googleUser) {
      throw new Error("Please sign in with Google first.");
    }
    const compressed = await compressImageIfNeeded(file);
    const token = await googleUser.getIdToken();
    const signRes = await fetch("/api/tutor-portal/sign-upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        mimeType: compressed.type,
        fileSize: compressed.size,
      }),
    });
    const signData = (await signRes.json()) as {
      cloudName?: string;
      apiKey?: string;
      timestamp?: number;
      signature?: string;
      folder?: string;
      error?: string;
    };

    if (!signRes.ok || !signData.cloudName || !signData.signature) {
      throw new Error(signData.error || "Unable to prepare CV upload.");
    }

    const uploaded = await uploadToCloudinary(compressed, {
      cloudName: signData.cloudName,
      apiKey: signData.apiKey ?? "",
      timestamp: signData.timestamp ?? 0,
      signature: signData.signature,
      folder: signData.folder ?? "scholarlink/tutors",
      resourceType: "image",
    });

    if (!uploaded.secureUrl) {
      throw new Error("CV upload did not return an image URL.");
    }
    return {
      url: uploaded.secureUrl,
      publicId: uploaded.publicId,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!googleUser || !matchedTutor) {
      setSubmitError("Please sign in with your registered Google account first.");
      return;
    }

    if (!form.name.trim() || !form.role.trim() || !form.degree.trim()) {
      setSubmitError("Please fill in your full name, role/title, and qualification.");
      return;
    }

    const parsedExp = form.experienceText.trim()
      ? Number(form.experienceText.trim())
      : null;
    if (
      parsedExp !== null &&
      (!Number.isFinite(parsedExp) || parsedExp < 0 || parsedExp > 60)
    ) {
      setSubmitError("Experience years must be a number between 0 and 60.");
      return;
    }

    setSubmitting(true);
    try {
      const token = await googleUser.getIdToken();
      const res = await fetch("/api/tutor-portal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          submitterNote: form.submitterNote.trim() || null,
          proposed: {
            name: form.name.trim(),
            role: form.role.trim(),
            degree: form.degree.trim(),
            gender: form.gender,
            image: form.image.trim() || null,
            imagePublicId: form.imagePublicId.trim() || null,
            phone: form.phone.trim() || null,
            email: form.email.trim() || null,
            bio: form.bio.trim() || null,
            expertise: parseCsv(form.expertiseText),
            experienceYears: parsedExp,
            languages: parseCsv(form.languagesText),
            teachingMode: form.teachingMode,
            availability: form.availability.trim() || null,
            showPhonePublicly: form.showPhonePublicly,
            showEmailPublicly: form.showEmailPublicly,
            cvImages: form.cvImages,
            introVideoUrl: form.introVideoUrl.trim() || null,
            curricula: form.curricula,
            teachingHighlights: parseLines(form.teachingHighlightsText).slice(0, 5),
            education: form.education.filter((entry) => entry.title.trim()),
            customHighlights: form.customHighlights.filter(
              (stat) => stat.label.trim() && stat.value.trim()
            ),
            socialLinks:
              form.linkedinUrl.trim() || form.portfolioUrl.trim()
                ? {
                    linkedin: form.linkedinUrl.trim() || null,
                    portfolio: form.portfolioUrl.trim() || null,
                  }
                : null,
          },
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        autoApproved?: boolean;
        tutor?: TutorMember;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Could not submit your profile update.");
      }

      if (json.tutor) {
        setMatchedTutor(json.tutor);
        setForm(formFromTutor(json.tutor));
      }

      setSubmittedResult({
        autoApproved: Boolean(json.autoApproved),
        name: form.name.trim(),
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const previewTags = useMemo(
    () => parseCsv(form.expertiseText).slice(0, 6),
    [form.expertiseText]
  );
  const previewAvatar = form.image.trim()
    ? form.image.trim()
    : form.gender === "male"
    ? "/assets/placeholders/tutor-male.svg"
    : "/assets/placeholders/tutor-female.svg";

  // 1. Loading Auth / Profile State
  if (!authReady || loadingProfile) {
    return <TutorPortalLoadingCard loadingProfile={loadingProfile} />;
  }

  // 2. Signed Out — Google Sign-In Gate
  if (!googleUser) {
    return (
      <TutorPortalSignInGate
        signingIn={signingIn}
        isFirebaseConfigured={isFirebaseClientConfigured}
        authError={authError}
        onSignIn={() => void handleGoogleSignIn()}
      />
    );
  }

  // 3. Signed In — Google Account Not Registered to Any Active Tutor
  if (unregisteredEmail !== null) {
    return (
      <TutorPortalUnregisteredCard
        email={unregisteredEmail}
        onSwitchAccount={() => void handleGoogleSignIn()}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  // 4. Unexpected Profile Load Error
  if (profileError || !matchedTutor) {
    return (
      <TutorPortalErrorCard
        message={profileError || "Could not load your tutor profile."}
        onRetry={() => void fetchTutorProfile(googleUser)}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  // 5. Success Confirmation Screen
  if (submittedResult) {
    return (
      <TutorPortalSuccessCard
        autoApproved={submittedResult.autoApproved}
        name={submittedResult.name}
        onBackToProfile={() => {
          setSubmittedResult(null);
          void fetchTutorProfile(googleUser);
        }}
      />
    );
  }

  // 6. Verified Tutor Editor (locked exclusively to their own profile)
  return (
    <div className="space-y-5">
      {/* Verified Session Header Card */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#111115] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
              Verified Tutor Portal
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-primary dark:text-white sm:text-3xl">
              {matchedTutor.name?.trim() || googleUser.displayName || "Complete Your Profile"}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Signed in via Google as{" "}
              <span className="font-semibold text-primary dark:text-slate-200">
                {googleUser.email}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!matchedTutor.isDraft ? (
              <Link
                href={`/tutors/${encodeURIComponent(matchedTutor.id)}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-accent dark:hover:text-accent"
              >
                <span>View Public Page</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:border-red-300 hover:text-red-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Approval Mode Pill */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {matchedTutor.autoApproveEdits ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Trusted Tutor · Edits publish immediately</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary dark:bg-white/10 dark:text-slate-200">
              <ShieldCheck className="h-3.5 w-3.5 text-accent-dark dark:text-accent" />
              <span>Admin Reviewed · Edits go live after approval</span>
            </span>
          )}
        </div>

        {/* First-Time Setup Welcome Notice for Email-Invited Tutors */}
        {matchedTutor.isDraft ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900 dark:border-sky-500/35 dark:bg-sky-500/10 dark:text-sky-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <span>
              <span className="font-bold">Welcome to Scholarlink!</span> Fill in your name,
              role, degree, photo, bio, and portfolio details below.{" "}
              {matchedTutor.autoApproveEdits
                ? "Once you save, your public tutor profile will go live right away."
                : "Once submitted, Admin will review and publish your profile."}
            </span>
          </div>
        ) : null}

        {/* Pending Update Notice */}
        {pendingSubmission ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-200">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              You have a pending profile update submitted on{" "}
              <span className="font-bold">{formatDate(pendingSubmission.submittedAt)}</span>{" "}
              waiting for Admin review. Submitting again will send a newer update request.
            </span>
          </div>
        ) : null}
      </div>

      {/* Profile Update Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-6 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#111115] sm:p-8"
      >
        {/* Photo Upload Section */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-[#09090b]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full ring-2 ring-accent/40">
              <Image
                src={previewAvatar}
                alt={form.name || "Tutor photo preview"}
                fill
                className="object-cover"
                sizes="80px"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-xs font-bold text-primary dark:text-white">
                Profile Photo (Optional)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload a clear headshot directly from your phone or computer (JPG, PNG, or WebP, max 5 MB).
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void handlePhotoUpload(file);
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-primary-light disabled:opacity-60 dark:bg-accent dark:text-primary"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{uploadingPhoto ? "Uploading..." : "Upload Photo"}</span>
                </button>
                {form.image ? (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, image: "", imagePublicId: "" }))}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:text-red-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Use Default Avatar</span>
                  </button>
                ) : null}
              </div>
              {uploadError ? (
                <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                  {uploadError}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {/* Core Identity Fields */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Full Name (with Title) *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Ms. Fakeha Ali Khan"
              className="form-field w-full"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Role / Designation *
            </label>
            <input
              type="text"
              value={form.role}
              onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
              placeholder="e.g., O/A Level Physics Specialist"
              className="form-field w-full"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Qualification / Degree *
            </label>
            <input
              type="text"
              value={form.degree}
              onChange={(e) => setForm((prev) => ({ ...prev, degree: e.target.value }))}
              placeholder="e.g., MPhil Physics, MS Biotechnology"
              className="form-field w-full"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Experience (Years)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={form.experienceText}
                onChange={(e) => setForm((prev) => ({ ...prev, experienceText: e.target.value }))}
                placeholder="e.g., 6"
                className="form-field w-full"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Avatar Style
              </label>
              <select
                value={form.gender}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, gender: e.target.value as TutorGender }))
                }
                className="form-field w-full"
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
          </div>
        </div>

        {/* Subjects / Expertise */}
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
            Subjects &amp; Areas of Expertise (comma-separated)
          </label>
          <input
            type="text"
            value={form.expertiseText}
            onChange={(e) => setForm((prev) => ({ ...prev, expertiseText: e.target.value }))}
            placeholder="e.g., IGCSE Biology, O/A Level Chemistry, Past Paper Drills"
            className="form-field w-full"
          />
          {previewTags.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {previewTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-primary dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Bio */}
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
            About You (Shown on your public tutor page &amp; card preview)
          </label>
          <textarea
            rows={4}
            maxLength={1200}
            value={form.bio}
            onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
            placeholder="Describe your teaching style, student outcomes, and exam boards you specialize in..."
            className="form-field w-full resize-y"
          />
        </div>

        {/* Languages, Mode, Availability */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Languages
            </label>
            <input
              type="text"
              value={form.languagesText}
              onChange={(e) => setForm((prev) => ({ ...prev, languagesText: e.target.value }))}
              placeholder="English, Urdu, Arabic"
              className="form-field w-full"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Teaching Mode
            </label>
            <select
              value={form.teachingMode}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  teachingMode: e.target.value as TutorTeachingMode,
                }))
              }
              className="form-field w-full"
            >
              <option value="Online">Online</option>
              <option value="Hybrid">Hybrid</option>
              <option value="In-person">In-person</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Availability (Optional)
            </label>
            <input
              type="text"
              value={form.availability}
              onChange={(e) => setForm((prev) => ({ ...prev, availability: e.target.value }))}
              placeholder="Mon–Fri | 4 PM – 9 PM PKT"
              className="form-field w-full"
            />
          </div>
        </div>

        {/* Optional Public Contact + Modular Portfolio Customization */}
        <div className="grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-5 dark:border-white/10 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Display Email (Optional)
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="your.email@example.com"
              className="form-field w-full"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Phone / WhatsApp Number (Optional)
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="+92 300 1234567"
              className="form-field w-full"
            />
          </div>
        </div>

        {/* Rich Portfolio Customization Sections (CV Images, Video, Boards, Education, Highlights, Contact Toggles) */}
        <TutorPortfolioFields
          values={{
            cvImages: form.cvImages,
            introVideoUrl: form.introVideoUrl,
            curricula: form.curricula,
            teachingHighlightsText: form.teachingHighlightsText,
            education: form.education,
            customHighlights: form.customHighlights,
            showPhonePublicly: form.showPhonePublicly,
            showEmailPublicly: form.showEmailPublicly,
            linkedinUrl: form.linkedinUrl,
            portfolioUrl: form.portfolioUrl,
          }}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          onUploadCvImage={handleCvImageUpload}
          hasPhone={Boolean(form.phone.trim())}
          hasEmail={Boolean(form.email.trim())}
        />

        {!matchedTutor.autoApproveEdits ? (
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Note for Admin (Optional, not shown publicly)
            </label>
            <input
              type="text"
              value={form.submitterNote}
              onChange={(e) => setForm((prev) => ({ ...prev, submitterNote: e.target.value }))}
              placeholder="e.g., Added my CV image and updated exam boards"
              className="form-field w-full"
            />
          </div>
        ) : null}

        {submitError ? (
          <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {matchedTutor.autoApproveEdits
              ? "Your account has trusted auto-publish enabled."
              : "Changes go live only after an Admin approves them."}
          </p>
          <button
            type="submit"
            disabled={submitting || uploadingPhoto}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-accent px-7 py-3 text-sm font-extrabold text-primary transition hover:bg-accent-light disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>
              {submitting
                ? "Submitting..."
                : matchedTutor.autoApproveEdits
                ? "Save & Publish Profile"
                : "Submit for Admin Approval"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
