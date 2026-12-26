"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  Globe2,
  Link2,
  Loader2,
  LogOut,
  MessageCircle,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { clientAuth, isFirebaseClientConfigured } from "@/lib/firebase-client";
import { signInWithGooglePopup } from "@/lib/firebase-google-auth";
import { uploadToCloudinary } from "@/lib/cloudinary-client";
import { formatFileSize } from "@/lib/programs";
import { PORTAL_ROUTES } from "@/lib/portal-routes";
import {
  DEFAULT_TUTOR_HIRING_CONFIG,
  type TutorApplicationStatus,
  type TutorGender,
  type TutorHiringConfig,
} from "@/lib/tutors";

const HIGHLIGHTS = [
  {
    icon: Globe2,
    title: "Global 1-on-1 Students",
    detail: "Teach learners across the GCC, UK, Canada, and worldwide.",
  },
  {
    icon: Clock,
    title: "Flexible Remote Slots",
    detail: "Pick evening, weekend, or daytime hours that fit your schedule.",
  },
  {
    icon: Users,
    title: "Zero Admin Hassle",
    detail: "We handle student matching, trial demos, and fee coordination.",
  },
] as const;

const HIRING_STEPS = [
  { num: "01", title: "Apply Online", note: "2-minute profile + CV" },
  { num: "02", title: "10-Min Demo", note: "Brief Zoom / WhatsApp call" },
  { num: "03", title: "Start Teaching", note: "Portal access & first students" },
] as const;

const SCHOLARLINK_WHATSAPP = "923310207775";

type SubmittedSummary = {
  fullName: string;
  degree: string;
  experienceYears: number | null;
  subjects: string[];
  languages: string[];
  whatsapp: string;
  cityCountry: string;
  googleEmail: string;
};

type ExistingAppSummary = {
  id: string;
  status: TutorApplicationStatus;
  fullName: string;
  submittedAt: string;
};

type ApplicationFormState = {
  fullName: string;
  whatsapp: string;
  cityCountry: string;
  timezone: string;
  gender: TutorGender;
  degree: string;
  experienceText: string;
  subjectsText: string;
  languagesText: string;
  availability: string;
  bio: string;
  demoVideoUrl: string;
  resumeUrl: string;
  resumeFileName: string;
  resumeFileSizeBytes?: number;
  resumePublicId: string;
  resumeResourceType: "raw" | "image" | null;
  referredBy: string;
};

const EMPTY_FORM: ApplicationFormState = {
  fullName: "",
  whatsapp: "",
  cityCountry: "",
  timezone: "",
  gender: "female",
  degree: "",
  experienceText: "",
  subjectsText: "",
  languagesText: "",
  availability: "",
  bio: "",
  demoVideoUrl: "",
  resumeUrl: "",
  resumeFileName: "",
  resumeFileSizeBytes: undefined,
  resumePublicId: "",
  resumeResourceType: null,
  referredBy: "",
};

function parseCsv(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of text.split(",")) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function isValidHttpUrl(raw: string): boolean {
  const normalized = normalizeUrlInput(raw);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      parsed.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

function countDigits(raw: string): number {
  return raw.replace(/[^\d]/g, "").length;
}

function detectBrowserTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz || "UTC";
  } catch {
    return "UTC";
  }
}

function formatDate(iso?: string | null): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(ms));
}

interface BecomeTutorViewProps {
  initialHiringConfig?: TutorHiringConfig;
}

export function BecomeTutorView({ initialHiringConfig }: BecomeTutorViewProps) {
  const [hiringConfig, setHiringConfig] = useState<TutorHiringConfig>(
    initialHiringConfig ?? DEFAULT_TUTOR_HIRING_CONFIG
  );

  const [authReady, setAuthReady] = useState(!isFirebaseClientConfigured);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [checkingStatus, setCheckingStatus] = useState(false);
  const [isAlreadyTutor, setIsAlreadyTutor] = useState(false);
  const [existingApp, setExistingApp] = useState<ExistingAppSummary | null>(null);

  const [step, setStep] = useState<1 | 2>(1);
  const [editingTimezone, setEditingTimezone] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const [cvMode, setCvMode] = useState<"upload" | "link">("upload");

  const [form, setForm] = useState<ApplicationFormState>(EMPTY_FORM);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [cvUploadError, setCvUploadError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedSummary | null>(null);

  const applicationSectionRef = useRef<HTMLElement | null>(null);
  const cvFileInputRef = useRef<HTMLInputElement | null>(null);

  const scrollToApplication = useCallback(() => {
    applicationSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, []);

  // Auto-detect applicant's timezone once on mount
  useEffect(() => {
    const detected = detectBrowserTimezone();
    setForm((prev) => (prev.timezone ? prev : { ...prev, timezone: detected }));
  }, []);

  // Only fetch hiring config if not hydrated from server
  useEffect(() => {
    if (initialHiringConfig) return;
    let cancelled = false;
    fetch("/api/tutor-applications/config", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ data?: TutorHiringConfig }>)
      .then((json) => {
        if (!cancelled && json.data) {
          setHiringConfig(json.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialHiringConfig]);

  const checkExistingStatus = useCallback(async (user: User) => {
    setCheckingStatus(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/tutor-applications", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as {
          isAlreadyTutor?: boolean;
          existingApplication?: ExistingAppSummary | null;
        };
        setIsAlreadyTutor(Boolean(json.isAlreadyTutor));
        setExistingApp(json.existingApplication ?? null);
      }
    } catch {
      // Allow form to proceed on transient check error; POST still guards duplicates
    } finally {
      setCheckingStatus(false);
    }
  }, []);

  useEffect(() => {
    if (!clientAuth) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(clientAuth, (user) => {
      const isGoogle = Boolean(
        user?.providerData?.some((p) => p.providerId === "google.com")
      );
      if (user && isGoogle) {
        setGoogleUser(user);
        setForm((prev) => ({
          ...prev,
          fullName: prev.fullName || user.displayName || "",
        }));
        setAuthReady(true);
        void checkExistingStatus(user);
      } else {
        setGoogleUser(null);
        setIsAlreadyTutor(false);
        setExistingApp(null);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [checkExistingStatus]);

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
    setIsAlreadyTutor(false);
    setExistingApp(null);
    setSubmittedSummary(null);
    setStep(1);
    setSubmitError(null);
    setCvUploadError(null);
    setForm({ ...EMPTY_FORM, timezone: detectBrowserTimezone() });
  };

  const handleContinueStepOne = () => {
    setSubmitError(null);
    if (!form.fullName.trim()) {
      setSubmitError("Please enter your full name.");
      return;
    }
    if (!form.whatsapp.trim() || countDigits(form.whatsapp) < 8) {
      setSubmitError(
        "Please enter a valid WhatsApp number with country code (at least 8 digits)."
      );
      return;
    }
    setStep(2);
    scrollToApplication();
  };

  const handleCvFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !googleUser) return;

    setCvUploadError(null);
    setSubmitError(null);

    const lower = file.name.toLowerCase();
    const isImage =
      ["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      /\.(jpe?g|png|webp)$/i.test(lower);
    const isDoc =
      [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ].includes(file.type) || /\.(pdf|docx?)$/i.test(lower);

    if (!isDoc && !isImage) {
      setCvUploadError(
        "Please upload a PDF, Word (.doc/.docx), or JPG/PNG CV file."
      );
      return;
    }

    const maxBytes = isImage ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      setCvUploadError(
        isImage
          ? "CV image must be 5 MB or smaller."
          : "CV document must be 10 MB or smaller."
      );
      return;
    }

    setUploadingCv(true);
    setUploadProgress(8);
    try {
      const token = await googleUser.getIdToken();
      const signRes = await fetch("/api/tutor-applications/sign-upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mimeType: file.type,
          fileName: file.name,
          fileSize: file.size,
        }),
      });

      const signJson = (await signRes.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        data?: {
          uploadUrl: string;
          apiKey: string;
          timestamp: number;
          folder: string;
          signature: string;
          resourceType: "raw" | "image";
        };
      } | null;

      if (!signRes.ok || !signJson?.ok || !signJson.data) {
        throw new Error(
          signJson?.error || "Could not prepare CV upload. Try pasting a link instead."
        );
      }

      const uploaded = await uploadToCloudinary(
        file,
        {
          uploadUrl: signJson.data.uploadUrl,
          apiKey: signJson.data.apiKey,
          timestamp: signJson.data.timestamp,
          signature: signJson.data.signature,
          folder: signJson.data.folder,
          resourceType: signJson.data.resourceType,
        },
        { onProgress: (pct) => setUploadProgress(pct) }
      );

      setForm((prev) => ({
        ...prev,
        resumeUrl: uploaded.secureUrl,
        resumeFileName: file.name,
        resumeFileSizeBytes: uploaded.bytes ?? file.size,
        resumePublicId: uploaded.publicId,
        resumeResourceType: signJson.data!.resourceType,
      }));
    } catch (err) {
      setCvUploadError(
        err instanceof Error ? err.message : "Failed to upload CV document."
      );
    } finally {
      setUploadingCv(false);
    }
  };

  const clearUploadedCv = () => {
    setForm((prev) => ({
      ...prev,
      resumeUrl: "",
      resumeFileName: "",
      resumeFileSizeBytes: undefined,
      resumePublicId: "",
      resumeResourceType: null,
    }));
    setCvUploadError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!googleUser) {
      setSubmitError("Please sign in with Google first.");
      return;
    }

    const subjects = parseCsv(form.subjectsText);
    const languages = parseCsv(form.languagesText);

    if (!form.fullName.trim() || countDigits(form.whatsapp) < 8) {
      setStep(1);
      setSubmitError("Please complete your full name and valid WhatsApp number.");
      return;
    }

    if (!form.degree.trim()) {
      setSubmitError("Please enter your highest qualification or degree.");
      return;
    }

    if (subjects.length === 0) {
      setSubmitError("Please list at least one specific subject you teach.");
      return;
    }

    if (languages.length === 0) {
      setSubmitError("Please list at least one teaching language (e.g., English, Urdu).");
      return;
    }

    if (form.bio.trim().length < 30) {
      setSubmitError("Please write at least 30 characters in your teaching bio.");
      return;
    }

    const normalizedResumeUrl = normalizeUrlInput(form.resumeUrl);
    if (!normalizedResumeUrl || !isValidHttpUrl(normalizedResumeUrl)) {
      setSubmitError(
        "Please upload your CV document (PDF/Word/Image) or provide a valid CV / LinkedIn link."
      );
      return;
    }

    const normalizedDemoUrl = form.demoVideoUrl.trim()
      ? normalizeUrlInput(form.demoVideoUrl)
      : null;
    if (normalizedDemoUrl && !isValidHttpUrl(normalizedDemoUrl)) {
      setSubmitError("Demo video link must be a valid URL (e.g., youtube.com/...).");
      return;
    }

    const parsedExp = form.experienceText.trim()
      ? Number(form.experienceText.trim())
      : null;
    if (
      parsedExp !== null &&
      (!Number.isFinite(parsedExp) || parsedExp < 0 || parsedExp > 60)
    ) {
      setSubmitError("Years of experience must be between 0 and 60.");
      return;
    }

    setSubmitting(true);
    try {
      const token = await googleUser.getIdToken();
      const res = await fetch("/api/tutor-applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          whatsapp: form.whatsapp.trim(),
          cityCountry: form.cityCountry.trim() || null,
          timezone: form.timezone.trim() || detectBrowserTimezone(),
          gender: form.gender,
          degree: form.degree.trim(),
          experienceYears: parsedExp,
          subjects,
          languages,
          availability: form.availability.trim() || null,
          bio: form.bio.trim(),
          demoVideoUrl: normalizedDemoUrl,
          resumeUrl: normalizedResumeUrl,
          resumeFileName: form.resumeFileName || null,
          resumePublicId: form.resumePublicId || null,
          resumeResourceType: form.resumeResourceType,
          referredBy: form.referredBy.trim() || null,
        }),
      });

      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Could not submit your application.");
      }

      setSubmittedSummary({
        fullName: form.fullName.trim(),
        degree: form.degree.trim(),
        experienceYears: parsedExp,
        subjects,
        languages,
        whatsapp: form.whatsapp.trim(),
        cityCountry: form.cityCountry.trim(),
        googleEmail: googleUser.email ?? "",
      });
      scrollToApplication();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const subjectPreview = useMemo(
    () => parseCsv(form.subjectsText).slice(0, 8),
    [form.subjectsText]
  );

  const languagePreview = useMemo(
    () => parseCsv(form.languagesText).slice(0, 6),
    [form.languagesText]
  );

  const bioLength = form.bio.trim().length;
  const hasUploadedCvFile = Boolean(form.resumePublicId && form.resumeUrl);

  const hasActiveApplication =
    existingApp &&
    (existingApp.status === "new" ||
      existingApp.status === "shortlisted" ||
      existingApp.status === "interviewed" ||
      existingApp.status === "hired");

  const whatsappFollowUpHref = useMemo(() => {
    if (submittedSummary) {
      const lines = [
        "Assalam o Alaikum Scholarlink, I just submitted my Tutor Application on the website:",
        `• Name: ${submittedSummary.fullName}`,
        `• Qualification: ${submittedSummary.degree}${
          submittedSummary.experienceYears !== null
            ? ` (${submittedSummary.experienceYears}+ yrs exp)`
            : ""
        }`,
        `• Subjects: ${submittedSummary.subjects.join(", ")}`,
        `• Teaching Languages: ${submittedSummary.languages.join(", ")}`,
        submittedSummary.cityCountry ? `• Location: ${submittedSummary.cityCountry}` : null,
        submittedSummary.googleEmail ? `• Google Email: ${submittedSummary.googleEmail}` : null,
        `• WhatsApp: ${submittedSummary.whatsapp}`,
        "• CV: Uploaded with application",
      ].filter(Boolean);
      return `https://wa.me/${SCHOLARLINK_WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`;
    }
    if (existingApp && existingApp.status !== "hired") {
      const msg = `Assalam o Alaikum Scholarlink, I applied to join as a tutor (${existingApp.fullName}, ${googleUser?.email ?? ""}) and wanted to follow up on my application.`;
      return `https://wa.me/${SCHOLARLINK_WHATSAPP}?text=${encodeURIComponent(msg)}`;
    }
    return null;
  }, [existingApp, googleUser?.email, submittedSummary]);

  return (
    <>
      {/* 1. Focused Hero Banner */}
      <PageBanner
        breadcrumbLabel="Become a Tutor"
        eyebrow="Teach With Scholarlink"
        title="Teach Global Students Online"
        description="Join our vetted network of subject specialists, Quran teachers, IELTS coaches, and coding mentors teaching live 1-on-1 classes."
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {hiringConfig.isHiring ? (
            <a
              href="#tutor-application"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-xs font-extrabold text-primary transition hover:bg-accent-light"
            >
              <span>Apply Now</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </a>
          ) : null}
          <Link
            href={PORTAL_ROUTES.tutor}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <span>Tutor Portal</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </PageBanner>

      {/* 2. Compact Priority Subjects Strip */}
      {hiringConfig.isHiring && hiringConfig.prioritySubjects.length > 0 ? (
        <section className="border-b border-slate-200/80 bg-[#f4f7fb] py-4 dark:border-amber-100/10 dark:bg-[#110f0c]">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex shrink-0 items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                  <Briefcase className="h-3 w-3" />
                </span>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary dark:text-[#f7f4ee]">
                  {hiringConfig.headline}
                </p>
              </div>

              <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                {hiringConfig.prioritySubjects.map((subject) => (
                  <span
                    key={subject}
                    className="shrink-0 whitespace-nowrap rounded-full border border-primary/15 bg-white px-3 py-1 text-xs font-semibold text-primary dark:border-amber-100/15 dark:bg-[#161410] dark:text-stone-200"
                  >
                    {subject}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. Simplistic Highlights + 3-Step Hiring Strip (Minimal Text) */}
      <section className="bg-white py-8 dark:bg-[#0b0a08] sm:py-12">
        <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
          {/* 3 Compact Perks */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-slate-200/90 bg-[#f8fafc] p-4 dark:border-amber-100/15 dark:bg-[#161410] sm:flex-col sm:gap-2.5 sm:p-5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-amber-300/10 dark:text-accent">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-primary dark:text-[#f7f4ee]">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-stone-400">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3-Step Onboarding Timeline + Single Baseline Note */}
          <div className="rounded-2xl border border-slate-200/90 bg-[#f4f7fb] p-4 dark:border-amber-100/15 dark:bg-[#161410] sm:p-5">
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {HIRING_STEPS.map((s) => (
                <div key={s.num} className="min-w-0">
                  <p className="font-display text-[11px] font-extrabold tracking-widest text-accent-dark dark:text-accent">
                    {s.num}
                  </p>
                  <p className="mt-0.5 text-xs font-extrabold text-primary dark:text-[#f7f4ee] sm:text-sm">
                    {s.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-stone-400 sm:text-xs">
                    {s.note}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3.5 border-t border-slate-200/80 pt-3 text-[11px] font-medium text-slate-600 dark:border-amber-100/10 dark:text-stone-400 sm:text-xs">
              <strong className="text-primary dark:text-[#f7f4ee]">Baseline:</strong>{" "}
              Strong subject command · Clear communication · Laptop &amp; reliable internet.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Guided 2-Step Application Section */}
      <section
        ref={applicationSectionRef}
        id="tutor-application"
        className="scroll-mt-24 border-t border-slate-200/80 bg-[#e9eff6] py-9 dark:border-amber-100/10 dark:bg-[#110f0c] sm:py-14"
      >
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="mb-6 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
              Tutor Application
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-extrabold text-primary dark:text-[#f7f4ee] sm:text-3xl">
              {hiringConfig.isHiring ? "Apply in 2 Short Steps" : "Applications Paused"}
            </h2>
            {hiringConfig.isHiring ? (
              <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-600 dark:text-stone-400 sm:text-sm">
                Sign in with Google once — if selected, this becomes your Tutor Portal login.
              </p>
            ) : null}
          </div>

          {!hiringConfig.isHiring ? (
            <div className="rounded-3xl border border-slate-300/80 bg-white p-7 text-center shadow-sm dark:border-amber-100/15 dark:bg-[#161410] sm:p-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-700 dark:text-accent">
                <Briefcase className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee]">
                We&apos;re Not Actively Hiring Right Now
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 dark:text-stone-400 sm:text-sm">
                Our tutor roster is currently full. Check back soon or reach out on WhatsApp if you specialize in high-demand exam boards.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <a
                  href="https://wa.me/923310207775?text=Hello%20Scholarlink%2C%20I%20would%20like%20to%20inquire%20about%20future%20tutoring%20openings."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-emerald-600 px-5 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Contact Academic Desk</span>
                </a>
                <Link
                  href="/tutors"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-slate-300 px-5 text-xs font-bold text-primary dark:border-amber-100/15 dark:text-stone-200"
                >
                  <span>Meet Our Tutors</span>
                </Link>
              </div>
            </div>
          ) : !authReady || checkingStatus ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white py-14 dark:border-amber-100/15 dark:bg-[#161410]">
              <Loader2 className="h-6 w-6 animate-spin text-accent" />
              <p className="text-xs font-semibold text-slate-500 dark:text-stone-400">
                Checking account status...
              </p>
            </div>
          ) : !googleUser ? (
            <div className="rounded-3xl border border-slate-300/80 bg-white p-6 text-center shadow-sm dark:border-amber-100/15 dark:bg-[#161410] sm:p-9">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary dark:bg-amber-300/10 dark:text-accent">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="mt-3.5 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee] sm:text-xl">
                Verify Your Google Account
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-600 dark:text-stone-400 sm:text-sm">
                Quick sign-in prevents spam and lets us link your Tutor Portal immediately once approved.
              </p>
              {authError ? (
                <div className="mx-auto mt-4 flex max-w-md items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-left text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              ) : null}
              <GoogleSignInButton
                loading={signingIn}
                disabled={!isFirebaseClientConfigured}
                onClick={() => void handleGoogleSignIn()}
                className="mt-5"
              />
            </div>
          ) : isAlreadyTutor ? (
            <div className="rounded-3xl border border-emerald-300/80 bg-white p-7 text-center shadow-sm dark:border-emerald-500/30 dark:bg-[#161410]">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              <h3 className="mt-3 font-display text-xl font-extrabold text-primary dark:text-[#f7f4ee]">
                You&apos;re Already a Registered Tutor
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-600 dark:text-stone-400 sm:text-sm">
                {googleUser.email} is already linked to an active Scholarlink tutor profile.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <Link
                  href={PORTAL_ROUTES.tutor}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-accent px-6 text-xs font-extrabold text-primary transition hover:bg-accent-light"
                >
                  <span>Open Tutor Portal</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-slate-300 px-4 text-xs font-bold text-slate-600 dark:border-amber-100/15 dark:text-stone-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Switch Account</span>
                </button>
              </div>
            </div>
          ) : submittedSummary || hasActiveApplication ? (
            <div className="space-y-5 rounded-3xl border border-emerald-300/80 bg-white p-6 text-center shadow-sm dark:border-emerald-500/30 dark:bg-[#161410] sm:p-9">
              <div>
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-xl font-extrabold text-primary dark:text-[#f7f4ee] sm:text-2xl">
                  {submittedSummary
                    ? "Application Received!"
                    : existingApp?.status === "hired"
                    ? "You've Been Approved!"
                    : "Application Under Review"}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 dark:text-stone-300 sm:text-sm">
                  Thank you,{" "}
                  <span className="font-bold text-primary dark:text-[#f7f4ee]">
                    {submittedSummary?.fullName || existingApp?.fullName}
                  </span>
                  .{" "}
                  {existingApp?.status === "hired"
                    ? "Sign in to the Tutor Portal with this Google account to complete your live profile."
                    : "Our academic team will review your CV and reach out on WhatsApp within 2–4 days for a brief 10-minute demo if shortlisted."}
                </p>
                {existingApp && !submittedSummary ? (
                  <p className="mt-2.5 text-[11px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
                    Status: {existingApp.status} · Submitted {formatDate(existingApp.submittedAt)}
                  </p>
                ) : null}
              </div>

              {/* Quicker Response WhatsApp Option (Matches Request a Tutor Flow) */}
              {whatsappFollowUpHref ? (
                <div className="rounded-2xl border border-emerald-600/30 bg-emerald-50/80 p-5 text-center dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <p className="font-display text-sm font-extrabold text-emerald-950 dark:text-emerald-200 sm:text-base">
                    Want a quicker response?
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-emerald-900/85 dark:text-emerald-200/80">
                    {submittedSummary
                      ? "Send your pre-filled application summary straight to our academic desk on WhatsApp for faster review."
                      : "Message our academic desk directly on WhatsApp for a faster status update."}
                  </p>
                  <a
                    href={whatsappFollowUpHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 sm:w-auto sm:text-sm"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Also Submit on WhatsApp</span>
                  </a>
                </div>
              ) : null}

              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                <Link
                  href={existingApp?.status === "hired" ? PORTAL_ROUTES.tutor : "/tutors"}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-primary px-6 text-xs font-bold text-white dark:bg-accent dark:text-primary"
                >
                  <span>
                    {existingApp?.status === "hired" ? "Open Tutor Portal" : "Meet Our Tutors"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-slate-300 px-4 text-xs font-bold text-slate-600 dark:border-amber-100/15 dark:text-stone-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              noValidate
              className="space-y-5 rounded-3xl border border-slate-300/80 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] sm:p-7"
            >
              {/* Signed-in Strip + Step Indicator */}
              <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-4 dark:border-amber-100/10">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div className="flex min-w-0 items-center gap-2 text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="truncate font-semibold">{googleUser.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="shrink-0 font-bold text-slate-600 underline underline-offset-2 hover:text-red-600 dark:text-stone-300"
                  >
                    Switch
                  </button>
                </div>

                {/* Clean 2-Step Bar */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitError(null);
                      setStep(1);
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      step === 1
                        ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                        : "border-slate-200 bg-slate-50 text-slate-600 dark:border-amber-100/10 dark:bg-[#1e1b16] dark:text-stone-300"
                    }`}
                  >
                    <span className="opacity-75">1.</span>
                    <span>Basics</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleContinueStepOne}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      step === 2
                        ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                        : "border-slate-200 bg-slate-50 text-slate-600 dark:border-amber-100/10 dark:bg-[#1e1b16] dark:text-stone-300"
                    }`}
                  >
                    <span className="opacity-75">2.</span>
                    <span>Teaching &amp; CV</span>
                  </button>
                </div>
              </div>

              {/* STEP 1 — Basics & Contact */}
              {step === 1 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-stone-300">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        autoComplete="name"
                        required
                        value={form.fullName}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, fullName: e.target.value }))
                        }
                        placeholder="e.g., Ms. Ayesha Siddiqui"
                        className="form-field w-full"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-stone-300">
                        WhatsApp Number (with country code) *
                      </label>
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        value={form.whatsapp}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, whatsapp: e.target.value }))
                        }
                        placeholder="+92 300 1234567"
                        className="form-field w-full"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-stone-300">
                        City &amp; Country
                      </label>
                      <input
                        type="text"
                        value={form.cityCountry}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, cityCountry: e.target.value }))
                        }
                        placeholder="e.g., Lahore, Pakistan / London, UK"
                        className="form-field w-full"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-stone-300">
                        Gender
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(["female", "male"] as const).map((g) => {
                          const active = form.gender === g;
                          return (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, gender: g }))}
                              className={`min-h-[44px] rounded-xl border text-xs font-bold capitalize transition ${
                                active
                                  ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                                  : "border-slate-300/80 bg-slate-50 text-slate-700 dark:border-amber-100/15 dark:bg-[#1e1b16] dark:text-stone-300"
                              }`}
                            >
                              {g}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Auto-Detected Timezone (Editable on tap) */}
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-amber-100/10 dark:bg-[#1e1b16]/70">
                    {editingTimezone ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={form.timezone}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, timezone: e.target.value }))
                          }
                          placeholder="e.g., Asia/Karachi or Europe/London"
                          className="form-field flex-1 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setEditingTimezone(false)}
                          className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-white dark:bg-accent dark:text-primary"
                        >
                          Done
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-stone-400">
                        <span>
                          Timezone:{" "}
                          <strong className="text-primary dark:text-[#f7f4ee]">
                            {form.timezone || "Auto-detected"}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingTimezone(true)}
                          className="font-bold text-primary underline underline-offset-2 dark:text-accent"
                        >
                          Change
                        </button>
                      </div>
                    )}
                  </div>

                  {submitError ? (
                    <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={handleContinueStepOne}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-extrabold text-primary transition hover:bg-accent-light"
                  >
                    <span>Continue to Teaching Profile</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                /* STEP 2 — Teaching Profile & Mandatory CV */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-stone-300">
                        Highest Qualification / Degree *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.degree}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, degree: e.target.value }))
                        }
                        placeholder="e.g., MPhil Chemistry, BS CS, Shahadat ul Almiya"
                        className="form-field w-full"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-stone-300">
                        Experience (Years)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={60}
                        value={form.experienceText}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, experienceText: e.target.value }))
                        }
                        placeholder="e.g., 4"
                        className="form-field w-full"
                      />
                    </div>
                  </div>

                  {/* Specific Subjects */}
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-stone-300">
                      Specific Subjects You Teach (comma-separated) *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.subjectsText}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, subjectsText: e.target.value }))
                      }
                      placeholder="e.g., IGCSE Physics, O Level Maths, IELTS Writing"
                      className="form-field w-full"
                    />
                    {subjectPreview.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {subjectPreview.map((subj) => (
                          <span
                            key={subj}
                            className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary dark:bg-amber-200/10 dark:text-amber-200"
                          >
                            {subj}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {/* Teaching Languages (Comma-Separated, Required) */}
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-stone-300">
                      Teaching Languages (comma-separated) *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.languagesText}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, languagesText: e.target.value }))
                      }
                      placeholder="e.g., English, Urdu, Arabic"
                      className="form-field w-full"
                    />
                    {languagePreview.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {languagePreview.map((lang) => (
                          <span
                            key={lang}
                            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-amber-100/15 dark:bg-[#1e1b16] dark:text-stone-300"
                          >
                            {lang}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {/* Short Teaching Bio with Character Counter */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-stone-300">
                        Short Teaching Bio &amp; Approach *
                      </label>
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          bioLength > 0 && bioLength < 30
                            ? "text-amber-600 dark:text-amber-300"
                            : "text-slate-400 dark:text-stone-500"
                        }`}
                      >
                        {bioLength} / 1200 {bioLength < 30 ? "(min 30)" : ""}
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      required
                      maxLength={1200}
                      value={form.bio}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, bio: e.target.value }))
                      }
                      placeholder="Share your teaching style, exam results, and 1-on-1 mentoring experience..."
                      className="form-field w-full resize-y"
                    />
                  </div>

                  {/* MANDATORY CV Document Upload OR CV / LinkedIn Link */}
                  <div className="space-y-3 rounded-2xl border border-primary/20 bg-primary/[0.04] p-4 dark:border-amber-300/25 dark:bg-amber-300/[0.06]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-primary dark:text-[#f7f4ee]">
                          CV / Resume Document *
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-stone-400">
                          Upload your CV file (PDF, Word, or image) or attach a CV / LinkedIn link.
                        </p>
                      </div>
                      <div className="inline-flex rounded-full border border-slate-300/80 bg-white p-0.5 text-[11px] font-bold dark:border-amber-100/15 dark:bg-[#161410]">
                        <button
                          type="button"
                          onClick={() => setCvMode("upload")}
                          className={`rounded-full px-2.5 py-1 transition ${
                            cvMode === "upload"
                              ? "bg-primary text-white dark:bg-accent dark:text-primary"
                              : "text-slate-600 dark:text-stone-400"
                          }`}
                        >
                          Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setCvMode("link")}
                          className={`rounded-full px-2.5 py-1 transition ${
                            cvMode === "link"
                              ? "bg-primary text-white dark:bg-accent dark:text-primary"
                              : "text-slate-600 dark:text-stone-400"
                          }`}
                        >
                          Paste Link
                        </button>
                      </div>
                    </div>

                    <input
                      ref={cvFileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleCvFileSelected(e)}
                      className="hidden"
                    />

                    {hasUploadedCvFile ? (
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300/70 bg-white p-3 dark:border-emerald-500/30 dark:bg-[#161410]">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            <FileText className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-primary dark:text-[#f7f4ee]">
                              {form.resumeFileName || "Uploaded CV"}
                            </p>
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                              Uploaded
                              {formatFileSize(form.resumeFileSizeBytes)
                                ? ` · ${formatFileSize(form.resumeFileSizeBytes)}`
                                : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <a
                            href={form.resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Preview uploaded CV"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-primary dark:border-amber-100/15 dark:text-stone-200"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={clearUploadedCv}
                            aria-label="Remove uploaded CV"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-600 dark:border-red-500/30 dark:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : cvMode === "upload" ? (
                      <div className="space-y-2">
                        <button
                          type="button"
                          disabled={uploadingCv}
                          onClick={() => cvFileInputRef.current?.click()}
                          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/35 bg-white px-4 py-3 text-xs font-bold text-primary transition hover:border-primary hover:bg-slate-50 disabled:opacity-60 dark:border-amber-300/35 dark:bg-[#161410] dark:text-[#f7f4ee] dark:hover:border-accent"
                        >
                          {uploadingCv ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin text-accent" />
                              <span>Uploading CV... {uploadProgress}%</span>
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 text-accent-dark dark:text-accent" />
                              <span>Tap to Upload CV (PDF, Word, or JPG/PNG · Max 10 MB)</span>
                            </>
                          )}
                        </button>
                        {uploadingCv ? (
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                            <div
                              className="h-full bg-accent transition-all duration-200"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <div className="relative">
                        <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          inputMode="url"
                          value={form.resumeUrl}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              resumeUrl: e.target.value,
                              resumeFileName: "",
                              resumePublicId: "",
                              resumeResourceType: null,
                            }))
                          }
                          placeholder="drive.google.com/... or linkedin.com/in/..."
                          className="form-field w-full pl-9"
                        />
                      </div>
                    )}

                    {cvUploadError ? (
                      <p className="text-xs font-semibold text-red-600 dark:text-red-300">
                        {cvUploadError}
                      </p>
                    ) : null}
                  </div>

                  {/* Collapsible Optional Extras */}
                  <div className="rounded-2xl border border-slate-200/80 dark:border-amber-100/10">
                    <button
                      type="button"
                      onClick={() => setShowOptional((prev) => !prev)}
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-slate-700 dark:text-stone-300"
                    >
                      <span>Optional Details (Availability, Demo Video, Referral)</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          showOptional ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {showOptional ? (
                      <div className="space-y-3 border-t border-slate-200/80 p-4 dark:border-amber-100/10">
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-stone-300">
                            Weekly Availability
                          </label>
                          <input
                            type="text"
                            value={form.availability}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                availability: e.target.value,
                              }))
                            }
                            placeholder="e.g., Mon–Sat, 5 PM – 10 PM"
                            className="form-field w-full"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-stone-300">
                              Demo Video Link
                            </label>
                            <input
                              type="text"
                              inputMode="url"
                              value={form.demoVideoUrl}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  demoVideoUrl: e.target.value,
                                }))
                              }
                              placeholder="youtube.com/... or drive.google.com/..."
                              className="form-field w-full"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-stone-300">
                              Referred By (Tutor Name)
                            </label>
                            <input
                              type="text"
                              value={form.referredBy}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  referredBy: e.target.value,
                                }))
                              }
                              placeholder="Optional"
                              className="form-field w-full"
                            />
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {submitError ? (
                    <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  ) : null}

                  <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitError(null);
                        setStep(1);
                      }}
                      className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-slate-300 px-5 text-xs font-bold text-slate-700 transition hover:border-primary/40 dark:border-amber-100/15 dark:text-stone-300"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>

                    <button
                      type="submit"
                      disabled={submitting || uploadingCv}
                      className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-accent px-7 text-sm font-extrabold text-primary transition hover:bg-accent-light disabled:opacity-60 sm:flex-none"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span>{submitting ? "Submitting..." : "Submit Application"}</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>
      </section>
    </>
  );
}
