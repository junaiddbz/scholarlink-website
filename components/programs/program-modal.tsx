"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  MessageCircle,
  Share2,
  ShieldAlert,
  Star,
  Target,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  buildProgramWhatsappLink,
  formatFileSize,
  formatProgramBoardsSummary,
  formatTutoringSchedule,
  inferProgramCurricula,
  inferProgramType,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import {
  getCategoryTheme,
  getCustomFieldIcon,
  getProgramIcon,
} from "@/lib/program-themes";
import type { ReviewItem } from "@/lib/reviews";
import type { TutorMember } from "@/lib/tutors";
import { acquireScrollLock } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";

interface ProgramModalProps {
  program: Program | null;
  categoryMeta?: ProgramCategoryMeta;
  shareBasePath?: "/academic-tutoring" | "/courses";
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  currentIndex?: number;
  totalCount?: number;
  reviews?: ReviewItem[];
  tutors?: TutorMember[];
}

const STOP_WORDS = new Set([
  "course",
  "courses",
  "program",
  "programs",
  "track",
  "tutoring",
  "classes",
  "class",
  "studies",
  "foundation",
  "basics",
  "short",
  "skills",
  "bootcamp",
  "and",
  "for",
  "the",
  "with",
  "all",
  "levels",
  "level",
  "online",
  "language",
  "languages",
  "exam",
  "prep",
  "preparation",
  "complete",
  "mastery",
  "accelerator",
  "general",
]);

function extractMatchTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
}

function matchProgramReviews(
  program: Program,
  reviews: ReviewItem[],
  isTutoringProgram: boolean
): ReviewItem[] {
  if (!reviews.length) {
    return [];
  }

  const programTitleNorm = program.title.toLowerCase().trim();
  const programTokens = extractMatchTokens(
    `${program.title} ${program.subcategory}`
  );

  return reviews.filter((review) => {
    // 1. If a review is explicitly linked to a specific courseId, treat that link as authoritative
    if (review.courseId?.trim()) {
      return review.courseId.trim() === program.id;
    }

    const target = `${review.courseTitle ?? ""} ${review.program ?? ""}`
      .toLowerCase()
      .trim();
    if (!target) {
      return false;
    }

    // 2. Keep legacy free-text "Academic Tutoring / Academic Classes" reviews scoped to tutoring programs
    const isLegacyAcademicReview =
      /\bacademic\s+(tutoring|classes)\b/i.test(target) ||
      /\bo\s*-?\s*levels?\b|\ba\s*-?\s*levels?\b|\bigcse\b|\bgcse\b/i.test(target);
    if (isLegacyAcademicReview && !isTutoringProgram) {
      return false;
    }

    if (programTitleNorm.length >= 4 && target.includes(programTitleNorm)) {
      return true;
    }

    // 3. Whole-word token match (prevents loose substring false positives)
    const targetTokenSet = new Set(extractMatchTokens(target));
    return programTokens.some((token) => targetTokenSet.has(token));
  });
}

export function ProgramModal({
  program,
  categoryMeta,
  shareBasePath,
  onClose,
  onPrev,
  onNext,
  reviews = [],
}: ProgramModalProps) {
  const [copied, setCopied] = useState(false);
  const [activeReviewIndex, setActiveReviewIndex] = useState(0);
  const reviewsScrollRef = useRef<HTMLDivElement | null>(null);
  const programmaticScrollTimerRef = useRef<number | null>(null);

  const programType = program ? inferProgramType(program, categoryMeta) : "course";
  const isTutoring = programType === "tutoring";
  const curricula = useMemo(
    () => (program ? inferProgramCurricula(program, categoryMeta) : []),
    [categoryMeta, program]
  );

  const applicationHref = program
    ? `/request-tutor?source=program-modal&programType=${encodeURIComponent(
        programType
      )}&courseId=${encodeURIComponent(program.id)}&courseTitle=${encodeURIComponent(
        program.title
      )}&category=${encodeURIComponent(program.category)}`
    : "/request-tutor";

  const whatsappHref = program
    ? buildProgramWhatsappLink(program, categoryMeta?.title)
    : "https://wa.me/923310207775";

  useEffect(() => {
    setCopied(false);
    setActiveReviewIndex(0);
    if (programmaticScrollTimerRef.current !== null) {
      window.clearTimeout(programmaticScrollTimerRef.current);
      programmaticScrollTimerRef.current = null;
    }
    if (reviewsScrollRef.current) {
      reviewsScrollRef.current.scrollTo({ left: 0 });
    }
  }, [program?.id]);

  useEffect(() => {
    return () => {
      if (programmaticScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }
    };
  }, []);

  const scrollToReview = useCallback((index: number) => {
    const container = reviewsScrollRef.current;
    if (!container) return;
    const child = container.children[index] as HTMLElement | undefined;
    if (!child) return;

    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const targetLeft = Math.min(Math.max(0, child.offsetLeft), maxScroll);

    if (programmaticScrollTimerRef.current !== null) {
      window.clearTimeout(programmaticScrollTimerRef.current);
    }
    programmaticScrollTimerRef.current = window.setTimeout(() => {
      programmaticScrollTimerRef.current = null;
    }, 420);

    setActiveReviewIndex(index);
    container.scrollTo({
      left: targetLeft,
      behavior: "smooth",
    });
  }, []);

  const handleReviewsScroll = useCallback(() => {
    if (programmaticScrollTimerRef.current !== null) {
      return;
    }
    const container = reviewsScrollRef.current;
    if (!container) return;
    const children = Array.from(container.children) as HTMLElement[];
    if (children.length === 0) return;

    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const scrollLeft = container.scrollLeft;

    if (maxScroll > 0 && Math.abs(scrollLeft - maxScroll) <= 4) {
      setActiveReviewIndex(children.length - 1);
      return;
    }

    let closestIdx = 0;
    let closestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < children.length; i += 1) {
      const targetPos = Math.min(children[i].offsetLeft, maxScroll);
      const dist = Math.abs(targetPos - scrollLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }
    setActiveReviewIndex(closestIdx);
  }, []);

  const isOpen = Boolean(program);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const releaseScrollLock = acquireScrollLock();
    document.body.classList.add("course-modal-open");
    window.dispatchEvent(
      new CustomEvent("course-modal-state", { detail: { open: true } })
    );

    return () => {
      releaseScrollLock();
      document.body.classList.remove("course-modal-open");
      window.dispatchEvent(
        new CustomEvent("course-modal-state", { detail: { open: false } })
      );
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft" && onPrev) {
        event.preventDefault();
        onPrev();
      } else if (event.key === "ArrowRight" && onNext) {
        event.preventDefault();
        onNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose, onNext, onPrev]);

  const matchedReviews = useMemo(
    () => (program ? matchProgramReviews(program, reviews, isTutoring) : []),
    [isTutoring, program, reviews]
  );

  const avgRating = useMemo(() => {
    if (!matchedReviews.length) {
      return null;
    }
    const total = matchedReviews.reduce((acc, item) => acc + (item.rating || 5), 0);
    return (total / matchedReviews.length).toFixed(1);
  }, [matchedReviews]);

  const handleShare = async () => {
    if (!program || typeof window === "undefined") {
      return;
    }
    const resolvedBase =
      shareBasePath ?? (isTutoring ? "/academic-tutoring" : "/courses");
    const paramName = resolvedBase === "/courses" ? "course" : "program";
    const shareUrl = `${window.location.origin}${resolvedBase}?${paramName}=${encodeURIComponent(
      program.id
    )}`;

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      window.innerWidth < 768
    ) {
      try {
        await navigator.share({
          title: `${program.title} — Scholarlink Online Tutors`,
          text: program.description,
          url: shareUrl,
        });
        return;
      } catch {
        // User dismissed or share unavailable — fall through to clipboard copy
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked silently
    }
  };

  const Icon = program ? getProgramIcon(program.icon, program.category) : null;
  const theme = program
    ? getCategoryTheme(categoryMeta ?? { id: program.category })
    : null;

  const hasPdfPlan = Boolean(program?.planPdfUrl?.trim());
  const isPreviewDraft = program?.id === "preview-program" || program?.id === "preview-course";
  const pdfDownloadHref = program
    ? isPreviewDraft
      ? program.planPdfUrl ?? "#"
      : `/api/programs/${encodeURIComponent(program.id)}/plan`
    : "#";
  const pdfPreviewHref = program
    ? isPreviewDraft
      ? program.planPdfUrl ?? "#"
      : `/api/programs/${encodeURIComponent(program.id)}/plan?preview=1`
    : "#";
  const pdfSizeText = formatFileSize(program?.planPdfSizeBytes);

  const hasReviews = matchedReviews.length > 0 && Boolean(avgRating);

  return (
    <AnimatePresence>
      {program && Icon && theme ? (
        <m.div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-6 lg:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="program-modal-title"
        >
          <m.div
            className="modal-panel flex max-h-[92svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[1.5rem] border border-slate-300/90 bg-[#f4f7fb] shadow-[0_24px_60px_-16px_rgba(0,29,61,0.35)] dark:border-white/10 dark:bg-[#0d0d10] dark:shadow-none sm:max-h-[88vh] sm:rounded-[1.75rem]"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 34, mass: 0.8 }}
            style={{ willChange: "transform, opacity" }}
            onClick={(event) => event.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="flex shrink-0 justify-center bg-white pb-1 pt-2.5 dark:bg-transparent sm:hidden">
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>

            {/* Zone 1: Sticky Header */}
            <div className="z-10 flex shrink-0 items-start justify-between gap-3 border-b border-slate-200/95 bg-white px-4 pb-3.5 pt-2 dark:border-white/10 dark:bg-[#0d0d10]/95 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className={cn(
                    "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11",
                    theme.iconTileClassName
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-bold sm:text-[11px]",
                        theme.badgeClassName
                      )}
                    >
                      {categoryMeta?.title ?? program.subcategory}
                    </span>
                  </div>
                  <h3
                    id="program-modal-title"
                    className="font-display text-lg font-extrabold leading-tight text-primary dark:text-white sm:text-2xl"
                  >
                    {program.title}
                  </h3>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {!isPreviewDraft ? (
                  <button
                    type="button"
                    onClick={() => void handleShare()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100/80 px-3 text-xs font-bold text-slate-800 transition hover:border-primary/50 hover:bg-slate-100 hover:text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-accent/50 dark:hover:text-accent"
                    aria-label="Share program link"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="hidden sm:inline">Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Share</span>
                      </>
                    )}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-slate-100/80 text-slate-700 transition hover:border-primary/50 hover:bg-slate-200/70 hover:text-primary dark:border-white/15 dark:bg-transparent dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label="Close details modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Zone 2: Scrollable Summary Body */}
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-300">
                {program.description}
              </p>

              {/* Program Specs Grid (2-col grid; odd last tile spans full width) */}
              {(() => {
                const specTiles: Array<{
                  key: string;
                  label: string;
                  value: string;
                  icon?: typeof Clock3;
                }> = [
                  isTutoring
                    ? {
                        key: "boards",
                        label: "Boards & Levels",
                        value: formatProgramBoardsSummary(curricula),
                        icon: GraduationCap,
                      }
                    : {
                        key: "level",
                        label: "Skill Level",
                        value: program.level,
                        icon: Layers,
                      },
                  {
                    key: "duration",
                    label: isTutoring ? "Schedule" : "Course Duration",
                    value: isTutoring
                      ? formatTutoringSchedule(program.duration)
                      : program.duration || "Flexible pace",
                    icon: Clock3,
                  },
                  {
                    key: "format",
                    label: "Class Format",
                    value:
                      program.classFormat ||
                      (isTutoring ? "1-on-1 Live" : "1-on-1 & Small Group"),
                    icon: Users,
                  },
                  ...(program.targetAudience
                    ? [
                        {
                          key: "audience",
                          label: "Ideal For",
                          value: program.targetAudience,
                          icon: Target,
                        },
                      ]
                    : []),
                  ...(program.customFields ?? []).map((field, idx) => ({
                    key: `custom-${field.label}-${idx}`,
                    label: field.label,
                    value: field.value,
                    icon: getCustomFieldIcon(field.icon),
                  })),
                ];

                const isOddCount = specTiles.length % 2 === 1;

                return (
                  <div>
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Program Specs
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {specTiles.map((tile, idx) => {
                        const TileIcon = tile.icon;
                        const spanFull =
                          isOddCount && idx === specTiles.length - 1;
                        return (
                          <div
                            key={tile.key}
                            className={cn(
                              "rounded-xl border border-slate-300/90 bg-white p-3 shadow-[0_4px_14px_-10px_rgba(0,40,85,0.2)] dark:border-white/10 dark:bg-[#16161c] dark:shadow-none",
                              spanFull ? "col-span-2" : ""
                            )}
                          >
                            <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                              {TileIcon ? (
                                <TileIcon className="h-3 w-3 shrink-0 text-primary dark:text-accent" />
                              ) : null}
                              <span>{tile.label}</span>
                            </div>
                            <p className="text-xs font-bold leading-snug text-primary dark:text-white">
                              {tile.value}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Key Highlights */}
              {program.highlights && program.highlights.length > 0 ? (
                <div>
                  <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Key Highlights
                  </p>
                  <ul className="space-y-2">
                    {program.highlights.map((item, idx) => (
                      <li
                        key={`hl-${idx}`}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Dedicated Per-Program Full PDF Plan Callout */}
              {hasPdfPlan ? (
                <div className="flex flex-col justify-between gap-3.5 rounded-2xl border border-primary/25 bg-[#e8f0fa] p-4 dark:border-accent/25 dark:bg-accent/10 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white dark:bg-accent/20 dark:text-accent">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
                        {isTutoring ? "Program Outline (PDF)" : "Full Course Plan (PDF)"}
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold leading-snug text-primary dark:text-white">
                        {program.planPdfLabel?.trim() ||
                          `${program.title} — Complete Syllabus & Study Plan`}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {[
                          pdfSizeText ? `PDF · ${pdfSizeText}` : "PDF Document",
                          "Full outline, milestones & structure",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>

                  <div className="grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
                    <a
                      href={pdfPreviewHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-[#111115] dark:text-slate-100 dark:hover:border-accent/50 dark:hover:text-accent"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </a>
                    <a
                      href={pdfDownloadHref}
                      download={!isPreviewDraft}
                      target={isPreviewDraft ? "_blank" : undefined}
                      rel={isPreviewDraft ? "noopener noreferrer" : undefined}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-white transition hover:bg-primary-light dark:border dark:border-accent/40 dark:bg-accent/15 dark:text-accent dark:hover:bg-accent dark:hover:text-primary"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download PDF</span>
                    </a>
                  </div>
                </div>
              ) : null}

              {/* Prerequisites */}
              {program.prerequisites ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/10">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    <ShieldAlert className="h-3.5 w-3.5" />
                  </span>
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                      Prerequisites
                    </p>
                    <p className="mt-0.5 text-amber-950 dark:text-amber-100">
                      {program.prerequisites}
                    </p>
                  </div>
                </div>
              ) : null}

              {/* Verified Reviews */}
              {hasReviews ? (
                <div className="space-y-3 rounded-2xl border border-slate-300/90 bg-[#e9eff6]/90 p-4 dark:border-white/10 dark:bg-[#16161c]">
                  <div className="space-y-3">
                      {/* Sleek Reviews Header: Compact rating pill + consistent top-right All reviews */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900 ring-1 ring-amber-300/80 dark:bg-accent/15 dark:text-accent dark:ring-0">
                            <Star className="h-3 w-3 text-amber-500 dark:text-accent" fill="currentColor" />
                            <span>{avgRating}</span>
                          </span>
                          <span className="truncate text-xs font-bold text-slate-700 dark:text-slate-300">
                            {matchedReviews.length}{" "}
                            {matchedReviews.length === 1
                              ? "Verified Review"
                              : "Verified Reviews"}
                          </span>
                        </div>

                        <Link
                          href="/reviews"
                          onClick={onClose}
                          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-bold text-primary transition hover:text-primary-light hover:underline dark:text-accent"
                        >
                          <span>All reviews</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>

                      {/* Cohesive Horizontally Swipeable Review Strip */}
                      <div
                        ref={reviewsScrollRef}
                        onScroll={handleReviewsScroll}
                        className="relative flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                      >
                        {matchedReviews.map((review) => {
                          const initial =
                            review.authorName?.trim().charAt(0).toUpperCase() || "S";
                          return (
                            <Link
                              key={review.id}
                              href={`/reviews?review=${encodeURIComponent(review.id)}`}
                              onClick={onClose}
                              className={cn(
                                "group flex shrink-0 snap-start flex-col justify-between rounded-xl border border-slate-300/90 bg-white px-3.5 py-3 shadow-[0_4px_14px_-10px_rgba(0,40,85,0.2)] transition hover:border-primary/50 dark:border-white/[0.08] dark:bg-[#1b1b22] dark:shadow-none dark:hover:border-accent/50",
                                matchedReviews.length > 1
                                  ? "w-[86%] sm:w-[82%]"
                                  : "w-full"
                              )}
                            >
                              <p className="line-clamp-2 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                                &ldquo;{review.content}&rdquo;
                              </p>

                              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-2 dark:border-white/[0.06]">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-extrabold text-primary dark:bg-accent/15 dark:text-accent">
                                    {initial}
                                  </span>
                                  <p className="truncate text-[11px] font-semibold text-slate-700 dark:text-slate-400">
                                    {review.authorName}
                                    {review.location ? ` · ${review.location}` : ""}
                                  </p>
                                </div>

                                <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold text-primary transition group-hover:translate-x-0.5 dark:text-accent">
                                  <span>View</span>
                                  <ArrowRight className="h-2.5 w-2.5" />
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>

                      {/* Sleek Unified Bottom Controls: Pill Dots + Prev/Next Arrows */}
                      {matchedReviews.length > 1 ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {matchedReviews.map((review, idx) => (
                              <button
                                key={`rev-dot-${review.id}`}
                                type="button"
                                onClick={() => scrollToReview(idx)}
                                aria-label={`Show review ${idx + 1}`}
                                className={cn(
                                  "h-1.5 rounded-full transition-all",
                                  idx === activeReviewIndex
                                    ? "w-4 bg-primary dark:bg-accent"
                                    : "w-1.5 bg-slate-400/70 hover:bg-slate-500 dark:bg-white/25"
                                )}
                              />
                            ))}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                scrollToReview(
                                  (activeReviewIndex - 1 + matchedReviews.length) %
                                    matchedReviews.length
                                )
                              }
                              aria-label="Previous review"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-primary hover:text-primary dark:border-white/15 dark:bg-[#111115] dark:text-slate-300 dark:hover:border-accent dark:hover:text-accent"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                scrollToReview(
                                  (activeReviewIndex + 1) % matchedReviews.length
                                )
                              }
                              aria-label="Next review"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-primary hover:text-primary dark:border-white/15 dark:bg-[#111115] dark:text-slate-300 dark:hover:border-accent dark:hover:text-accent"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Zone 3: Pinned Bottom Action Footer */}
            <div className="shrink-0 border-t border-slate-200/95 bg-white px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-16px_rgba(0,40,85,0.16)] dark:border-white/10 dark:bg-[#09090b]/95 dark:shadow-none sm:px-6 sm:py-4">
              <div className="flex items-center gap-2.5">
                <Link
                  href={applicationHref}
                  onClick={onClose}
                  className="inline-flex min-h-[46px] flex-[1.3] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 py-2.5 text-center text-xs font-extrabold text-white shadow-[0_8px_20px_-10px_rgba(0,40,85,0.65)] transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:shadow-none dark:hover:bg-accent-light sm:px-5 sm:text-sm"
                >
                  {isTutoring ? (
                    <>
                      <span className="sm:hidden">Find a Tutor</span>
                      <span className="hidden sm:inline">Find a Tutor · Free Demo</span>
                    </>
                  ) : (
                    <span>Book Free Demo</span>
                  )}
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                </Link>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-600/35 bg-emerald-50 px-4 py-2.5 text-center text-xs font-bold text-emerald-900 transition hover:border-emerald-600/60 hover:bg-emerald-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-300 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/20 sm:px-5 sm:text-sm"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="sm:hidden">WhatsApp</span>
                  <span className="hidden sm:inline">WhatsApp Inquiry</span>
                </a>
              </div>
            </div>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
