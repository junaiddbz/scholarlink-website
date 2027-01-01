"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Loader2,
  MessageCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import {
  SearchableSelect,
  type SearchableOption,
} from "@/components/reviews/review-form-helpers";
import { useCatalogData } from "@/hooks/use-catalog-data";
import { WORLD_COUNTRIES } from "@/lib/countries";
import {
  buildTutorRequestSummary,
  COURSE_APPLICATION_TRACK,
  createInitialTutorRequestState,
  CURRICULUM_OPTIONS,
  detectUserLocaleDefaults,
  DRAFT_STORAGE_KEY,
  FORM_STEPS,
  GRADE_OPTIONS,
  isAdultLearnerGrade,
  isCurriculumOptional,
  RELATION_OPTIONS,
  SCHEDULE_CARDS,
  SELF_RELATION,
  TIMEZONE_OPTIONS,
  validateTutorRequestStep,
  WHATSAPP_NUMBER,
  type TutorRequestFieldErrors as FieldErrors,
  type TutorRequestState,
} from "@/lib/tutor-request";

interface TutorRequestQueryParams {
  source: string;
  sourceCourseId: string;
  sourceCourseTitle: string;
  sourceProgramType: string;
  sourceTutorId: string;
  sourceTutorName: string;
}

/**
 * Isolated query-param reader inside <Suspense fallback={null}> so the main
 * TutorRequestForm (including its <h1> PageBanner) renders cleanly in SSR HTML.
 */
function TutorRequestQuerySync({
  onParams,
}: {
  onParams: (params: TutorRequestQueryParams) => void;
}) {
  const searchParams = useSearchParams();
  const source = searchParams.get("source") || "request-tutor-direct";
  const sourceCourseId = searchParams.get("courseId") || "";
  const sourceCourseTitle =
    searchParams.get("courseTitle") || searchParams.get("programTitle") || "";
  const sourceProgramType = (searchParams.get("programType") || "").toLowerCase();
  const sourceTutorId = searchParams.get("tutorId")?.trim() || "";
  const sourceTutorName = searchParams.get("tutorName")?.trim() || "";

  useEffect(() => {
    onParams({
      source,
      sourceCourseId,
      sourceCourseTitle,
      sourceProgramType,
      sourceTutorId,
      sourceTutorName,
    });
  }, [
    onParams,
    source,
    sourceCourseId,
    sourceCourseTitle,
    sourceProgramType,
    sourceTutorId,
    sourceTutorName,
  ]);

  return null;
}

export function TutorRequestForm() {
  const { categories, programs } = useCatalogData();
  const [queryParams, setQueryParams] = useState<TutorRequestQueryParams>({
    source: "request-tutor-direct",
    sourceCourseId: "",
    sourceCourseTitle: "",
    sourceProgramType: "",
    sourceTutorId: "",
    sourceTutorName: "",
  });

  const handleQueryParams = useCallback((next: TutorRequestQueryParams) => {
    setQueryParams((prev) =>
      prev.source === next.source &&
      prev.sourceCourseId === next.sourceCourseId &&
      prev.sourceCourseTitle === next.sourceCourseTitle &&
      prev.sourceProgramType === next.sourceProgramType &&
      prev.sourceTutorId === next.sourceTutorId &&
      prev.sourceTutorName === next.sourceTutorName
        ? prev
        : next
    );
  }, []);

  const {
    source,
    sourceCourseId,
    sourceCourseTitle,
    sourceProgramType,
    sourceTutorId,
    sourceTutorName,
  } = queryParams;
  const isCourseEnrollment = sourceProgramType === "course";
  const isTutoringInquiry = sourceProgramType === "tutoring";

  const [step, setStep] = useState(1);
  const [subjectSearch, setSubjectSearch] = useState("");
  const [hasHydrated, setHasHydrated] = useState(false);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedRecord, setSubmittedRecord] = useState<{
    id: string;
    referenceCode: string;
    summaryText: string;
  } | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [form, setForm] = useState<TutorRequestState>(() =>
    createInitialTutorRequestState(
      sourceCourseTitle,
      sourceProgramType,
      sourceTutorName
    )
  );

  const formCardRef = useRef<HTMLDivElement | null>(null);

  const curriculumNotRequired = isCurriculumOptional(
    form.currentGrade,
    isCourseEnrollment
  );
  const isSelfApplicant = form.relation === SELF_RELATION;

  // Smoothly scroll back to the confirmation card on submit
  useEffect(() => {
    if (!submittedRecord) return;
    const frameId = window.requestAnimationFrame(() => {
      if (formCardRef.current) {
        formCardRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [submittedRecord]);

  useEffect(() => {
    const detected = detectUserLocaleDefaults();

    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          form?: Partial<TutorRequestState>;
          step?: number;
        };
        if (parsed.form) {
          setForm((prev) => {
            const mergedSubjects = sourceCourseTitle
              ? Array.from(
                  new Set([...(parsed.form?.targetSubjects ?? []), sourceCourseTitle])
                )
              : parsed.form?.targetSubjects ?? prev.targetSubjects;

            return {
              ...prev,
              ...parsed.form,
              schoolCurriculum:
                parsed.form?.schoolCurriculum ||
                (isCourseEnrollment ? COURSE_APPLICATION_TRACK : ""),
              targetSubjects: mergedSubjects,
              goals:
                parsed.form?.goals ||
                (sourceCourseTitle
                  ? isCourseEnrollment
                    ? `Interested in enrolling in ${sourceCourseTitle}.`
                    : `Looking for 1-on-1 tutoring for ${sourceCourseTitle}.`
                  : sourceTutorName
                    ? `Preferred tutor: ${sourceTutorName}.`
                    : prev.goals),
              country: parsed.form?.country || detected.country || "",
              timezone: parsed.form?.timezone || detected.timezone || "",
              consent: false,
            };
          });
          if (
            typeof parsed.step === "number" &&
            parsed.step >= 1 &&
            parsed.step <= 3
          ) {
            setStep(parsed.step);
          }
          setRestoredDraft(true);
          setHasHydrated(true);
          return;
        }
      }
    } catch {
      // Ignore invalid localStorage draft
    }

    setForm((prev) => {
      const mergedSubjects = sourceCourseTitle
        ? Array.from(new Set([...prev.targetSubjects, sourceCourseTitle]))
        : prev.targetSubjects;
      return {
        ...prev,
        schoolCurriculum:
          prev.schoolCurriculum ||
          (isCourseEnrollment ? COURSE_APPLICATION_TRACK : ""),
        targetSubjects: mergedSubjects,
        goals:
          prev.goals ||
          (sourceCourseTitle
            ? isCourseEnrollment
              ? `Interested in enrolling in ${sourceCourseTitle}.`
              : `Looking for 1-on-1 tutoring for ${sourceCourseTitle}.`
            : sourceTutorName
              ? `Preferred tutor: ${sourceTutorName}.`
              : ""),
        country: prev.country || detected.country || "",
        timezone: prev.timezone || detected.timezone || "",
      };
    });

    fetch("/api/geo", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((geo: { country?: string | null } | null) => {
        if (geo?.country) {
          setForm((prev) => ({
            ...prev,
            country: prev.country || geo.country || "",
          }));
        }
      })
      .catch(() => {
        // Ignore geo header failures
      });

    setHasHydrated(true);
  }, [isCourseEnrollment, sourceCourseTitle, sourceTutorName]);

  useEffect(() => {
    if (!hasHydrated || submittedRecord) {
      return;
    }

    const hasInput = Boolean(
      form.studentName.trim() ||
        form.currentGrade ||
        form.guardianName.trim() ||
        form.guardianEmail.trim() ||
        form.targetSubjects.length > 0
    );

    if (!hasInput) {
      return;
    }

    try {
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ form, step })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [form, hasHydrated, step, submittedRecord]);

  const gradeOptions = useMemo<SearchableOption[]>(
    () => GRADE_OPTIONS.map((opt) => ({ value: opt, label: opt })),
    []
  );

  const curriculumOptions = useMemo<SearchableOption[]>(
    () =>
      CURRICULUM_OPTIONS.map((opt) => ({
        value: opt,
        label: opt,
        subtitle:
          opt === COURSE_APPLICATION_TRACK
            ? "No school board required"
            : undefined,
      })),
    []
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

  const timezoneOptions = useMemo<SearchableOption[]>(
    () => TIMEZONE_OPTIONS.map((opt) => ({ value: opt, label: opt })),
    []
  );

  const allSubjectOptions = useMemo(() => {
    const categoryTitles = categories.map((item) => item.title);
    const programTitles = programs.map((program) => program.title);
    return Array.from(new Set([...categoryTitles, ...programTitles]));
  }, [categories, programs]);

  const filteredSubjectOptions = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) {
      return allSubjectOptions;
    }
    return allSubjectOptions.filter((option) =>
      option.toLowerCase().includes(q)
    );
  }, [allSubjectOptions, subjectSearch]);

  const clearFieldError = (key: keyof TutorRequestState) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const setValue = <K extends keyof TutorRequestState>(
    key: K,
    value: TutorRequestState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    clearFieldError(key);
  };

  const handleStudentNameChange = (nextName: string) => {
    setForm((prev) => ({
      ...prev,
      studentName: nextName,
      guardianName:
        prev.relation === SELF_RELATION ? nextName : prev.guardianName,
    }));
    clearFieldError("studentName");
    if (form.relation === SELF_RELATION) {
      clearFieldError("guardianName");
    }
  };

  const handleGradeChange = (nextGrade: string) => {
    const isAdult = isAdultLearnerGrade(nextGrade);
    setForm((prev) => ({
      ...prev,
      currentGrade: nextGrade,
      schoolCurriculum: isAdult
        ? COURSE_APPLICATION_TRACK
        : prev.schoolCurriculum === COURSE_APPLICATION_TRACK && !isCourseEnrollment
          ? ""
          : prev.schoolCurriculum,
      relation: isAdult ? SELF_RELATION : prev.relation,
      guardianName:
        isAdult && prev.studentName.trim()
          ? prev.studentName.trim()
          : prev.guardianName,
    }));
    clearFieldError("currentGrade");
    if (isAdult) {
      clearFieldError("schoolCurriculum");
      clearFieldError("guardianName");
    }
  };

  const handleRelationSelect = (nextRelation: string) => {
    setForm((prev) => ({
      ...prev,
      relation: nextRelation,
      guardianName:
        nextRelation === SELF_RELATION
          ? prev.studentName.trim() || prev.guardianName
          : prev.relation === SELF_RELATION &&
              prev.guardianName.trim() === prev.studentName.trim()
            ? ""
            : prev.guardianName,
    }));
    clearFieldError("relation");
    if (nextRelation === SELF_RELATION && form.studentName.trim()) {
      clearFieldError("guardianName");
    }
  };

  const toggleSubject = (subject: string) => {
    const exists = form.targetSubjects.includes(subject);
    const nextSubjects = exists
      ? form.targetSubjects.filter((item) => item !== subject)
      : [...form.targetSubjects, subject];
    setValue("targetSubjects", nextSubjects);
  };

  const clearDraftStorage = () => {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const resetDraft = () => {
    const detected = detectUserLocaleDefaults();
    clearDraftStorage();
    setForm({
      ...createInitialTutorRequestState("", "", ""),
      country: detected.country || "",
      timezone: detected.timezone || "",
    });
    setStep(1);
    setRestoredDraft(false);
    setSubmittedRecord(null);
    setSubmitError("");
    setErrors({});
  };

  const validateStep = (targetStep: number): FieldErrors =>
    validateTutorRequestStep(form, targetStep, { isCourseEnrollment });

  const handleNext = () => {
    const stepErrors = validateStep(step);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((prev) => Math.min(prev + 1, 3));
  };

  const handleBack = () => {
    setErrors({});
    setSubmitError("");
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmitRequest = async () => {
    const step1Errors = validateStep(1);
    const step2Errors = validateStep(2);
    const step3Errors = validateStep(3);
    const allErrors = { ...step1Errors, ...step2Errors, ...step3Errors };

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      if (Object.keys(step1Errors).length > 0) setStep(1);
      else if (Object.keys(step2Errors).length > 0) setStep(2);
      return;
    }

    setErrors({});
    setSubmitError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/tutor-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: form.studentName.trim(),
          studentAge: form.studentAge.trim() || null,
          currentGrade: form.currentGrade.trim(),
          schoolCurriculum:
            curriculumNotRequired &&
            (!form.schoolCurriculum.trim() ||
              form.schoolCurriculum.trim() === COURSE_APPLICATION_TRACK)
              ? null
              : form.schoolCurriculum.trim() || null,
          targetSubjects: form.targetSubjects,
          guardianName: form.guardianName.trim(),
          relation: form.relation.trim(),
          guardianPhone: form.guardianPhone.trim(),
          guardianEmail: form.guardianEmail.trim(),
          country: form.country.trim(),
          timezone: form.timezone.trim(),
          preferredSchedule: form.preferredSchedule.trim(),
          goals: form.goals.trim() || null,
          source,
          sourceCourseId: sourceCourseId || null,
          sourceCourseTitle: sourceCourseTitle || null,
          programType: sourceProgramType || null,
          preferredTutorId: sourceTutorId || null,
          preferredTutorName: sourceTutorName || null,
          website: websiteHoneypot,
        }),
      });

      const json = (await response.json()) as {
        ok?: boolean;
        id?: string;
        referenceCode?: string;
        error?: string;
      };

      if (!response.ok || !json.ok || !json.id) {
        throw new Error(json.error || "Could not submit your request.");
      }

      const refCode = json.referenceCode || "SL-REQ";
      const summaryText = buildTutorRequestSummary(form, {
        source,
        sourceCourseId,
        sourceCourseTitle,
        isCourseEnrollment,
        isTutoringInquiry,
        preferredTutorId: sourceTutorId,
        preferredTutorName: sourceTutorName,
        referenceCode: refCode,
      });

      clearDraftStorage();
      setSubmittedRecord({
        id: json.id,
        referenceCode: refCode,
        summaryText,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenWhatsAppFollowUp = () => {
    if (!submittedRecord) return;
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      submittedRecord.summaryText
    )}`;
    const popup = window.open(url, "_blank", "noopener,noreferrer");
    if (!popup) {
      window.location.href = url;
    }
  };

  const handleCopySummary = async () => {
    if (!submittedRecord) return;
    try {
      await navigator.clipboard.writeText(
        submittedRecord.summaryText.replace(/\*/g, "")
      );
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard not permitted
    }
  };

  const fieldClass = (hasError?: string) =>
    `form-field w-full transition ${
      hasError
        ? "border-red-500 ring-1 ring-red-500/35 focus:border-red-500 dark:border-red-400"
        : ""
    }`;

  const showCurriculumInReview =
    Boolean(form.schoolCurriculum.trim()) &&
    form.schoolCurriculum.trim() !== COURSE_APPLICATION_TRACK;

  return (
    <>
      <Suspense fallback={null}>
        <TutorRequestQuerySync onParams={handleQueryParams} />
      </Suspense>
      <PageBanner
        breadcrumbLabel={
          isCourseEnrollment ? "Book Course Demo" : "Request a Tutor"
        }
        eyebrow={
          isCourseEnrollment
            ? "Course • Free Trial Class"
            : isTutoringInquiry
              ? "Academic Tutoring • Free Trial Demo"
              : "Free Trial Demo • Start Anytime"
        }
        title={
          isCourseEnrollment
            ? sourceCourseTitle
              ? `Book Free Demo: ${sourceCourseTitle}`
              : "Book a Free Course Demo"
            : isTutoringInquiry && sourceCourseTitle
              ? `Find a Tutor: ${sourceCourseTitle}`
              : sourceTutorName
                ? `Request ${sourceTutorName}`
                : "Request a Tutor"
        }
        description={
          isCourseEnrollment
            ? "Share a few quick details and we will arrange a complimentary live course demo."
            : sourceTutorName
              ? `Share your details and we will check ${sourceTutorName}'s availability for a free demo class.`
              : "Share your learning goals in under a minute and get matched for a free 1-on-1 demo class."
        }
      />

      <section className="bg-[#e9eff6] py-6 dark:bg-black sm:py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Main Form Card */}
            <div ref={formCardRef} className="scroll-mt-24 lg:col-span-8">
              <div className="rounded-xl border border-slate-300/90 bg-white p-4 shadow-[0_14px_34px_-18px_rgba(0,40,85,0.2)] dark:border-white/15 dark:bg-[#111115] dark:shadow-none sm:rounded-2xl sm:p-8">
                {/* Honeypot */}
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

                {/* Header & Step Progress */}
                {!submittedRecord ? (
                  <>
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-extrabold text-primary dark:text-white sm:text-2xl">
                          {FORM_STEPS[step - 1]?.label}
                        </h2>
                        <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                          Step {step} of {FORM_STEPS.length}
                        </p>
                      </div>

                      {restoredDraft ? (
                        <button
                          type="button"
                          onClick={resetDraft}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-[#f4f7fb] px-3 py-1.5 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-accent"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reset Draft</span>
                        </button>
                      ) : null}
                    </div>

                    <div className="mb-6" aria-label="Request progress">
                      <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-300 dark:from-accent dark:to-amber-300"
                          style={{
                            width: `${(step / FORM_STEPS.length) * 100}%`,
                          }}
                        />
                      </div>
                      <ol className="grid grid-cols-3 gap-2">
                        {FORM_STEPS.map((item) => {
                          const isCompleted = item.id < step;
                          const isCurrent = item.id === step;
                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                disabled={!isCompleted}
                                onClick={() => {
                                  if (isCompleted) {
                                    setErrors({});
                                    setStep(item.id);
                                  }
                                }}
                                className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                                  isCurrent
                                    ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                                    : isCompleted
                                      ? "cursor-pointer border-emerald-500/45 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/80 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                                      : "cursor-default border-slate-300/70 bg-[#f4f7fb] text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-500"
                                }`}
                              >
                                {isCompleted ? (
                                  <Check className="h-3.5 w-3.5 shrink-0" />
                                ) : (
                                  <span className="shrink-0">{item.id}.</span>
                                )}
                                <span className="truncate sm:hidden">
                                  {item.shortLabel}
                                </span>
                                <span className="hidden truncate sm:inline">
                                  {item.label}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  </>
                ) : null}

                {sourceCourseTitle && !submittedRecord ? (
                  <div className="mb-4 flex items-center gap-2 rounded-xl border border-blue-300/80 bg-blue-50 px-3.5 py-2.5 text-xs font-bold text-blue-900 dark:border-blue-800/70 dark:bg-blue-950/40 dark:text-blue-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Pre-selected program: {sourceCourseTitle}</span>
                  </div>
                ) : null}

                {sourceTutorName && !submittedRecord ? (
                  <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-300/80 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 dark:border-accent/30 dark:bg-accent/10 dark:text-accent">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Preferred tutor: {sourceTutorName}</span>
                  </div>
                ) : null}

                {/* Confirmation View (Real Submit + Optional Faster WhatsApp Follow-Up) */}
                {submittedRecord ? (
                  <div className="space-y-6 py-2">
                    <div className="text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-700 ring-4 ring-emerald-600/10 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/10">
                        <CheckCircle2 className="h-6 w-6" />
                      </div>
                      <h2 className="mt-4 font-display text-xl font-extrabold tracking-tight text-primary dark:text-white sm:text-2xl">
                        Request Submitted!
                      </h2>
                      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                        We have received your request and our academic coordinator will reach out soon to schedule your free demo class.
                      </p>
                      <span className="mt-3 inline-flex items-center rounded-full border border-slate-300/90 bg-[#f4f7fb] px-3 py-1 text-xs font-extrabold text-primary dark:border-white/15 dark:bg-white/5 dark:text-accent">
                        Reference: {submittedRecord.referenceCode}
                      </span>
                    </div>

                    {/* Faster Response WhatsApp Card */}
                    <div className="rounded-2xl border border-emerald-600/30 bg-emerald-50/80 p-5 text-center dark:border-emerald-500/30 dark:bg-emerald-500/10">
                      <p className="font-display text-sm font-extrabold text-emerald-950 dark:text-emerald-200 sm:text-base">
                        Want a faster response?
                      </p>
                      <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-emerald-900/85 dark:text-emerald-200/80">
                        Send your pre-filled request summary straight to our coordinator on WhatsApp for priority demo scheduling.
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenWhatsAppFollowUp}
                        className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 sm:w-auto sm:text-sm"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>Send via WhatsApp</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 text-xs font-extrabold text-primary transition hover:border-primary hover:bg-slate-50 dark:border-white/20 dark:bg-white/5 dark:text-slate-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>
                          {copiedSummary ? "Copied Summary!" : "Copy Summary"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={resetDraft}
                        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-primary px-4 text-xs font-extrabold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary"
                      >
                        Submit Another Request
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* STEP 1: Student & Subjects */}
                {!submittedRecord && step === 1 ? (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="req-student-name"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Student Name *
                        </label>
                        <input
                          id="req-student-name"
                          className={fieldClass(errors.studentName)}
                          placeholder="Full name of student"
                          autoComplete="name"
                          value={form.studentName}
                          onChange={(e) => handleStudentNameChange(e.target.value)}
                        />
                        {errors.studentName ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {errors.studentName}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="req-student-age"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Student Age{" "}
                          <span className="font-semibold normal-case text-slate-500 dark:text-slate-400">
                            (Optional)
                          </span>
                        </label>
                        <input
                          id="req-student-age"
                          type="text"
                          inputMode="numeric"
                          className="form-field w-full"
                          placeholder="e.g., 14"
                          value={form.studentAge}
                          onChange={(e) => setValue("studentAge", e.target.value)}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="req-grade"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Grade / Level *
                        </label>
                        <SearchableSelect
                          id="req-grade"
                          options={gradeOptions}
                          value={form.currentGrade}
                          onChange={handleGradeChange}
                          placeholder="Type or select grade / level..."
                          emptyMessage="No matching grade or level."
                          hasError={Boolean(errors.currentGrade)}
                        />
                        {errors.currentGrade ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {errors.currentGrade}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <label
                            htmlFor="req-curriculum"
                            className="text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                          >
                            Curriculum / Track{" "}
                            {curriculumNotRequired ? (
                              <span className="font-semibold normal-case text-slate-500 dark:text-slate-400">
                                (Not required)
                              </span>
                            ) : (
                              "*"
                            )}
                          </label>
                        </div>
                        <SearchableSelect
                          id="req-curriculum"
                          options={curriculumOptions}
                          value={form.schoolCurriculum}
                          onChange={(val) => setValue("schoolCurriculum", val)}
                          placeholder={
                            curriculumNotRequired
                              ? "Not required (Course Application)"
                              : "Type or select curriculum / board..."
                          }
                          emptyMessage="No matching curriculum or track."
                          hasError={Boolean(errors.schoolCurriculum)}
                        />
                        {errors.schoolCurriculum ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {errors.schoolCurriculum}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* Interactive Searchable Subject Pill Picker */}
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <label
                          htmlFor="req-subject-search"
                          className="text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Target Subjects / Courses *
                        </label>
                        <span className="text-xs font-bold text-accent-dark dark:text-accent">
                          {form.targetSubjects.length} selected
                        </span>
                      </div>

                      {form.targetSubjects.length > 0 ? (
                        <div className="mb-2.5 flex flex-wrap gap-1.5">
                          {form.targetSubjects.map((subject) => (
                            <button
                              key={subject}
                              type="button"
                              onClick={() => toggleSubject(subject)}
                              className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary"
                            >
                              <span>{subject}</span>
                              <X className="h-3 w-3" />
                            </button>
                          ))}
                        </div>
                      ) : null}

                      <div
                        className={`rounded-xl border bg-[#f4f7fb] p-3 dark:bg-[#18181f] ${
                          errors.targetSubjects
                            ? "border-red-500 ring-1 ring-red-500/35 dark:border-red-400"
                            : "border-slate-300/85 dark:border-white/15"
                        }`}
                      >
                        <div className="relative mb-3">
                          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                          <input
                            id="req-subject-search"
                            type="search"
                            value={subjectSearch}
                            onChange={(e) => setSubjectSearch(e.target.value)}
                            placeholder="Filter subjects (e.g. Maths, Physics, IELTS, Quran, Python)..."
                            className="form-field w-full py-2 pl-9 pr-3 text-xs"
                          />
                        </div>

                        <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
                          {filteredSubjectOptions.map((subject) => {
                            const selected = form.targetSubjects.includes(subject);
                            return (
                              <button
                                key={subject}
                                type="button"
                                onClick={() => toggleSubject(subject)}
                                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                                  selected
                                    ? "border-primary bg-primary/10 text-primary dark:border-accent dark:bg-accent/20 dark:text-accent"
                                    : "border-slate-300/80 bg-white text-slate-700 hover:border-primary/50 dark:border-white/12 dark:bg-[#111115] dark:text-slate-200 dark:hover:border-accent/50"
                                }`}
                              >
                                {selected ? "✓ " : "+ "}
                                {subject}
                              </button>
                            );
                          })}
                          {filteredSubjectOptions.length === 0 ? (
                            <p className="py-2 text-xs text-slate-500 dark:text-slate-400">
                              No match found. You can note any custom subject in Step 2.
                            </p>
                          ) : null}
                        </div>
                      </div>
                      {errors.targetSubjects ? (
                        <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                          {errors.targetSubjects}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {/* STEP 2: Schedule & Contact */}
                {!submittedRecord && step === 2 ? (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200">
                          Who Is Applying?
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {RELATION_OPTIONS.map((rel) => {
                            const active = form.relation === rel;
                            return (
                              <button
                                key={rel}
                                type="button"
                                onClick={() => handleRelationSelect(rel)}
                                className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
                                  active
                                    ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                                    : "border-slate-300 bg-white text-primary hover:border-primary/50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                                }`}
                              >
                                {rel}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="req-guardian-name"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          {isSelfApplicant ? "Your Name *" : "Parent / Contact Name *"}
                        </label>
                        <input
                          id="req-guardian-name"
                          className={fieldClass(errors.guardianName)}
                          placeholder="Full name"
                          autoComplete="name"
                          value={form.guardianName}
                          onChange={(e) => setValue("guardianName", e.target.value)}
                        />
                        {errors.guardianName ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {errors.guardianName}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="req-phone"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          WhatsApp / Phone Number *
                        </label>
                        <input
                          id="req-phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          className={fieldClass(errors.guardianPhone)}
                          placeholder="+44 / +971 / +92 ..."
                          value={form.guardianPhone}
                          onChange={(e) => setValue("guardianPhone", e.target.value)}
                        />
                        {errors.guardianPhone ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {errors.guardianPhone}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="req-email"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Email Address *
                        </label>
                        <input
                          id="req-email"
                          type="email"
                          autoComplete="email"
                          className={fieldClass(errors.guardianEmail)}
                          placeholder="you@example.com"
                          value={form.guardianEmail}
                          onChange={(e) => setValue("guardianEmail", e.target.value)}
                        />
                        {errors.guardianEmail ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {errors.guardianEmail}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="req-country"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Country *
                        </label>
                        <SearchableSelect
                          id="req-country"
                          options={countryOptions}
                          value={form.country}
                          onChange={(val) => setValue("country", val)}
                          placeholder="Type or select country..."
                          emptyMessage="No matching country."
                          hasError={Boolean(errors.country)}
                        />
                        {errors.country ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {errors.country}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="req-timezone"
                          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                        >
                          Timezone *
                        </label>
                        <SearchableSelect
                          id="req-timezone"
                          options={timezoneOptions}
                          value={form.timezone}
                          onChange={(val) => setValue("timezone", val)}
                          placeholder="Type or select timezone..."
                          emptyMessage="No matching timezone."
                          hasError={Boolean(errors.timezone)}
                        />
                        {errors.timezone ? (
                          <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                            {errors.timezone}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* Visual Schedule Cards */}
                    <div>
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200">
                        Preferred Class Schedule *
                      </span>
                      <div className="grid grid-cols-2 gap-2.5">
                        {SCHEDULE_CARDS.map((card) => {
                          const active = form.preferredSchedule === card.value;
                          return (
                            <button
                              key={card.value}
                              type="button"
                              onClick={() =>
                                setValue("preferredSchedule", card.value)
                              }
                              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                                active
                                  ? "border-primary bg-primary/[0.08] dark:border-accent dark:bg-accent/15"
                                  : "border-slate-300/85 bg-[#f8fafc] hover:border-primary/50 hover:bg-white dark:border-white/15 dark:bg-white/5 dark:hover:border-accent/40"
                              }`}
                            >
                              <span className="text-xs font-extrabold text-primary dark:text-white">
                                {card.label}
                              </span>
                              <span className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                                {card.note}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {errors.preferredSchedule ? (
                        <p className="mt-1 text-xs font-semibold text-red-700 dark:text-red-400">
                          {errors.preferredSchedule}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="req-goals"
                        className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200"
                      >
                        Learning Goals or Notes{" "}
                        <span className="font-semibold normal-case text-slate-500 dark:text-slate-400">
                          (Optional)
                        </span>
                      </label>
                      <textarea
                        id="req-goals"
                        rows={3}
                        className="form-field w-full"
                        placeholder="e.g., Upcoming O Level exams in May, or looking to learn Spoken English..."
                        value={form.goals}
                        onChange={(e) => setValue("goals", e.target.value)}
                      />
                    </div>
                  </div>
                ) : null}

                {/* STEP 3: Review & Real Submit */}
                {!submittedRecord && step === 3 ? (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-300/85 bg-[#f4f7fb] p-4 dark:border-white/15 dark:bg-[#18181f]">
                        <div className="mb-2.5 flex items-center justify-between">
                          <p className="text-xs font-extrabold uppercase tracking-wide text-primary dark:text-slate-200">
                            Student &amp; Subjects
                          </p>
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="text-xs font-bold text-primary hover:underline dark:text-accent"
                          >
                            Edit
                          </button>
                        </div>
                        <dl className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                          <div>
                            <dt className="inline font-bold text-primary dark:text-white">
                              Name:{" "}
                            </dt>
                            <dd className="inline">{form.studentName}</dd>
                          </div>
                          {form.studentAge ? (
                            <div>
                              <dt className="inline font-bold text-primary dark:text-white">
                                Age:{" "}
                              </dt>
                              <dd className="inline">{form.studentAge}</dd>
                            </div>
                          ) : null}
                          <div>
                            <dt className="inline font-bold text-primary dark:text-white">
                              Level:{" "}
                            </dt>
                            <dd className="inline">{form.currentGrade}</dd>
                          </div>
                          {showCurriculumInReview ? (
                            <div>
                              <dt className="inline font-bold text-primary dark:text-white">
                                Curriculum / Track:{" "}
                              </dt>
                              <dd className="inline">{form.schoolCurriculum}</dd>
                            </div>
                          ) : null}
                          <div>
                            <dt className="inline font-bold text-primary dark:text-white">
                              Programs:{" "}
                            </dt>
                            <dd className="inline">
                              {form.targetSubjects.join(", ")}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-xl border border-slate-300/85 bg-[#f4f7fb] p-4 dark:border-white/15 dark:bg-[#18181f]">
                        <div className="mb-2.5 flex items-center justify-between">
                          <p className="text-xs font-extrabold uppercase tracking-wide text-primary dark:text-slate-200">
                            Schedule &amp; Contact
                          </p>
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="text-xs font-bold text-primary hover:underline dark:text-accent"
                          >
                            Edit
                          </button>
                        </div>
                        <dl className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                          <div>
                            <dt className="inline font-bold text-primary dark:text-white">
                              Contact:{" "}
                            </dt>
                            <dd className="inline">
                              {form.guardianName} ({form.relation})
                            </dd>
                          </div>
                          <div>
                            <dt className="inline font-bold text-primary dark:text-white">
                              Phone:{" "}
                            </dt>
                            <dd className="inline">{form.guardianPhone}</dd>
                          </div>
                          <div>
                            <dt className="inline font-bold text-primary dark:text-white">
                              Email:{" "}
                            </dt>
                            <dd className="inline break-all">
                              {form.guardianEmail}
                            </dd>
                          </div>
                          <div>
                            <dt className="inline font-bold text-primary dark:text-white">
                              Region:{" "}
                            </dt>
                            <dd className="inline">
                              {form.country} · {form.timezone}
                            </dd>
                          </div>
                          <div>
                            <dt className="inline font-bold text-primary dark:text-white">
                              Schedule:{" "}
                            </dt>
                            <dd className="inline">{form.preferredSchedule}</dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    {form.goals.trim() ? (
                      <div className="rounded-xl border border-slate-300/85 bg-[#f4f7fb] p-4 text-xs text-slate-700 dark:border-white/15 dark:bg-[#18181f] dark:text-slate-300">
                        <span className="font-bold text-primary dark:text-white">
                          Notes:{" "}
                        </span>
                        {form.goals}
                      </div>
                    ) : null}

                    <div>
                      <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                        <input
                          type="checkbox"
                          checked={form.consent}
                          onChange={(e) => setValue("consent", e.target.checked)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                        />
                        <span>
                          I confirm these details are accurate and consent to Scholarlink contacting me to schedule a free demo class.
                        </span>
                      </label>
                      {errors.consent ? (
                        <p className="mt-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
                          {errors.consent}
                        </p>
                      ) : null}
                    </div>

                    {submitError ? (
                      <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                        {submitError}
                      </div>
                    ) : null}

                    <div className="pt-1">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleSubmitRequest()}
                        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-primary-light disabled:opacity-60 dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Submitting Request...</span>
                          </>
                        ) : (
                          <>
                            <span>Submit Request</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                      <p className="mt-2.5 text-center text-xs text-slate-600 dark:text-slate-400">
                        After submitting, you&apos;ll also get a 1-tap WhatsApp option for faster scheduling.
                      </p>
                    </div>
                  </div>
                ) : null}

                {/* Step Navigation Buttons */}
                {!submittedRecord ? (
                  <div className="mt-7 flex items-center justify-between gap-3 border-t border-slate-200/90 pt-5 dark:border-white/10">
                    <button
                      type="button"
                      onClick={handleBack}
                      disabled={step === 1 || submitting}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-primary transition hover:border-primary disabled:opacity-40 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>

                    {step < 3 ? (
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary px-6 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
                      >
                        <span>Continue</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Trust Reassurance Sidebar (Desktop only — keeps mobile form clean & focused) */}
            <aside className="hidden space-y-5 lg:sticky lg:top-28 lg:col-span-4 lg:block">
              <div className="rounded-2xl border border-slate-300/90 bg-white p-6 shadow-[0_12px_30px_-18px_rgba(0,40,85,0.18)] dark:border-white/15 dark:bg-[#111115] dark:shadow-none">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-dark dark:text-accent">
                  What Happens Next
                </p>
                <ol className="mt-4 space-y-4 text-sm">
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white dark:bg-accent dark:text-primary">
                      1
                    </span>
                    <div>
                      <p className="font-bold text-primary dark:text-white">
                        Specialist Match
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        We pair the learner with a vetted subject tutor suited to their level.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white dark:bg-accent dark:text-primary">
                      2
                    </span>
                    <div>
                      <p className="font-bold text-primary dark:text-white">
                        Free Live Trial Class
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        Experience the teaching quality firsthand with zero obligation.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white dark:bg-accent dark:text-primary">
                      3
                    </span>
                    <div>
                      <p className="font-bold text-primary dark:text-white">
                        Flexible Weekly Plan
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        Start classes on your preferred timezone with parent progress updates.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="rounded-2xl border border-slate-300/90 bg-white p-6 shadow-[0_12px_30px_-18px_rgba(0,40,85,0.18)] dark:border-white/15 dark:bg-[#111115] dark:shadow-none">
                <ul className="space-y-3 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <li className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>100% Free Demo Class, No Upfront Fee</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Clock3 className="h-4 w-4 shrink-0 text-accent-dark dark:text-accent" />
                    <span>UK, GCC, Canada &amp; Global Timings</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <MessageCircle className="h-4 w-4 shrink-0 text-primary dark:text-sky-300" />
                    <span>Optional WhatsApp Follow-Up After Submit</span>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
