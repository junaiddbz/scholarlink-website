"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Globe,
  GraduationCap,
  Mail,
  MessageCircle,
  Phone,
  Share2,
  Star,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { acquireScrollLock } from "@/lib/scroll-lock";
import {
  inferProgramType,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import type { ReviewItem } from "@/lib/reviews";
import {
  getTutorAvailability,
  getTutorBio,
  getTutorDegree,
  getTutorExpertise,
  getTutorImage,
  getTutorLanguages,
  getTutorName,
  getTutorRole,
  isLeadTutor,
  type TutorMember,
} from "@/lib/tutors";
import { cn } from "@/lib/utils";

interface TutorModalProps {
  tutor: TutorMember | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  currentIndex?: number;
  totalCount?: number;
  programs?: Program[];
  categories?: ProgramCategoryMeta[];
  reviews?: ReviewItem[];
}

function normalizeNameToken(value?: string | null): string {
  if (!value) return "";
  return value
    .toLowerCase()
    .replace(/\b(ms|mr|mrs|dr|prof|sir|maam|miss)\.?\s*/g, "")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchTutorReviews(
  tutor: TutorMember,
  reviews: ReviewItem[]
): ReviewItem[] {
  if (!reviews.length) return [];
  const tutorId = tutor.id?.trim();
  const tutorNameNorm = normalizeNameToken(getTutorName(tutor));

  return reviews.filter((review) => {
    if (review.teacherId?.trim()) {
      return review.teacherId.trim() === tutorId;
    }
    const revTeacherNorm = normalizeNameToken(review.teacherName);
    if (!revTeacherNorm || !tutorNameNorm) return false;
    return (
      revTeacherNorm === tutorNameNorm ||
      (revTeacherNorm.length >= 5 && tutorNameNorm.includes(revTeacherNorm)) ||
      (tutorNameNorm.length >= 5 && revTeacherNorm.includes(tutorNameNorm))
    );
  });
}

export function TutorModal({
  tutor,
  onClose,
  onPrev,
  onNext,
  currentIndex,
  totalCount,
  programs = [],
  categories = [],
  reviews = [],
}: TutorModalProps) {
  const [copied, setCopied] = useState(false);
  const [activeReviewIndex, setActiveReviewIndex] = useState(0);
  const reviewsScrollRef = useRef<HTMLDivElement | null>(null);
  const programmaticScrollTimerRef = useRef<number | null>(null);

  const isOpen = Boolean(tutor);
  const canStep = Boolean(onPrev && onNext && (totalCount ?? 0) > 1);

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
  }, [tutor?.id]);

  useEffect(() => {
    return () => {
      if (programmaticScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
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
    if (!isOpen) return;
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
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, onNext, onPrev]);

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
    if (programmaticScrollTimerRef.current !== null) return;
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

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const assignedPrograms = useMemo(() => {
    if (!tutor?.id || programs.length === 0) return [];
    return programs.filter(
      (program) =>
        !program.isArchived &&
        !program.isDraft &&
        Array.isArray(program.tutorIds) &&
        program.tutorIds.includes(tutor.id)
    );
  }, [programs, tutor?.id]);

  const matchedReviews = useMemo(
    () => (tutor ? matchTutorReviews(tutor, reviews) : []),
    [reviews, tutor]
  );

  const avgRating = useMemo(() => {
    if (matchedReviews.length === 0) return null;
    const sum = matchedReviews.reduce(
      (acc, r) => acc + (r.teacherRating ?? r.rating ?? 5),
      0
    );
    return (sum / matchedReviews.length).toFixed(1);
  }, [matchedReviews]);

  const handleShare = async () => {
    if (!tutor || typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/tutors/${encodeURIComponent(
      tutor.id
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const tutorName = tutor ? getTutorName(tutor) : "";
  const tutorRole = tutor ? getTutorRole(tutor) : "";
  const lead = tutor ? isLeadTutor(tutor) : false;

  const phone = tutor?.phone?.trim() ?? "";
  const email = tutor?.email?.trim() ?? "";
  const hasDirectPhone =
    Boolean(phone) &&
    phone.toLowerCase() !== "inquire" &&
    tutor?.contactPreference !== "admin-desk";
  const hasDirectEmail =
    Boolean(email) && tutor?.contactPreference === "email";

  const requestHref = tutor
    ? `/request-tutor?source=tutor-modal&tutorId=${encodeURIComponent(
        tutor.id
      )}&tutorName=${encodeURIComponent(tutorName)}`
    : "/request-tutor";

  const whatsappHref = tutor
    ? `https://wa.me/923310207775?text=${encodeURIComponent(
        `Hello Scholarlink, I would like to book a free demo class with ${tutorName} (${tutorRole}).`
      )}`
    : "https://wa.me/923310207775";

  const specTiles = useMemo(() => {
    if (!tutor) return [];
    const tiles: Array<{
      key: string;
      label: string;
      value: string;
      icon: typeof GraduationCap;
    }> = [
      {
        key: "qualification",
        label: "Qualification",
        value: getTutorDegree(tutor),
        icon: GraduationCap,
      },
    ];

    if (typeof tutor.experienceYears === "number" && tutor.experienceYears > 0) {
      tiles.push({
        key: "experience",
        label: "Experience",
        value: `${tutor.experienceYears}+ Years Teaching`,
        icon: Award,
      });
    }

    const languages = getTutorLanguages(tutor);
    if (languages) {
      tiles.push({
        key: "languages",
        label: "Languages",
        value: languages,
        icon: Globe,
      });
    }

    const availability = getTutorAvailability(tutor);
    if (availability) {
      tiles.push({
        key: "availability",
        label: "Availability",
        value: availability,
        icon: Clock3,
      });
    }

    return tiles;
  }, [tutor]);

  const expertiseList = useMemo(
    () => (tutor ? getTutorExpertise(tutor) : []),
    [tutor]
  );

  const hasSocialProof =
    matchedReviews.length > 0 || assignedPrograms.length > 0;

  return (
    <AnimatePresence>
      {tutor ? (
        <m.div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-6 lg:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tutor-modal-title"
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

            {/* Zone 1: Sticky Header (Avatar + Identity + Share + Close) */}
            <div className="z-10 flex shrink-0 items-start justify-between gap-3 border-b border-slate-200/95 bg-white px-4 pb-3.5 pt-2 dark:border-white/10 dark:bg-[#0d0d10]/95 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-accent/45 sm:h-14 sm:w-14">
                  <Image
                    src={getTutorImage(tutor)}
                    alt={tutorName}
                    fill
                    className="object-cover"
                    sizes="56px"
                  />
                </div>

                <div className="min-w-0">
                  <span
                    className={cn(
                      "mb-1 inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                      lead
                        ? "bg-amber-100 text-amber-900 dark:bg-accent/15 dark:text-accent"
                        : "bg-blue-100 text-blue-900 dark:bg-blue-500/15 dark:text-blue-300"
                    )}
                  >
                    {lead ? "Lead Tutor" : "Subject Tutor"}
                  </span>
                  <h3
                    id="tutor-modal-title"
                    className="truncate font-display text-lg font-extrabold leading-tight text-primary dark:text-white sm:text-2xl"
                  >
                    {tutorName}
                  </h3>
                  <p className="mt-0.5 truncate text-xs font-semibold text-slate-600 dark:text-slate-300 sm:text-sm">
                    {tutorRole}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {tutor.id ? (
                  <button
                    type="button"
                    onClick={() => void handleShare()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100/80 px-3 text-xs font-bold text-slate-800 transition hover:border-primary/50 hover:bg-slate-100 hover:text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-accent/50 dark:hover:text-accent"
                    aria-label="Share tutor profile link"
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
                  aria-label="Close tutor profile modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Zone 2: Scrollable Summary Body */}
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6">
              {/* Bio */}
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-300">
                {getTutorBio(tutor)}
              </p>

              {/* Smart Adaptive 2-Col Specs Grid (Odd last tile spans full width) */}
              {specTiles.length > 0 ? (
                <div>
                  <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Tutor Profile
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {specTiles.map((tile, idx) => {
                      const TileIcon = tile.icon;
                      const spanFull =
                        specTiles.length % 2 === 1 && idx === specTiles.length - 1;
                      return (
                        <div
                          key={tile.key}
                          className={cn(
                            "rounded-xl border border-slate-300/90 bg-white p-3 shadow-[0_4px_14px_-10px_rgba(0,40,85,0.2)] dark:border-white/10 dark:bg-[#16161c] dark:shadow-none",
                            spanFull ? "col-span-2" : ""
                          )}
                        >
                          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                            <TileIcon className="h-3 w-3 shrink-0 text-primary dark:text-accent" />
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
              ) : null}

              {/* Subjects & Expertise Pills */}
              {expertiseList.length > 0 ? (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Subjects &amp; Expertise
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {expertiseList.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-slate-300/85 bg-white px-3 py-1 text-xs font-semibold text-primary shadow-sm dark:border-white/10 dark:bg-[#16161c] dark:text-slate-200 dark:shadow-none"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Programs Taught & Verified Student/Parent Reviews */}
              {hasSocialProof ? (
                <div className="space-y-3.5 rounded-2xl border border-slate-300/90 bg-[#e9eff6]/90 p-4 dark:border-white/10 dark:bg-[#16161c]">
                  {assignedPrograms.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                        <BookOpen className="h-3.5 w-3.5 text-primary dark:text-accent" />
                        <span>
                          {assignedPrograms.length === 1
                            ? "Program Taught"
                            : "Programs Taught"}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {assignedPrograms.map((program) => {
                          const pType = inferProgramType(
                            program,
                            categoryMap.get(program.category)
                          );
                          const href =
                            pType === "tutoring"
                              ? `/academic-tutoring?program=${encodeURIComponent(program.id)}`
                              : `/courses?course=${encodeURIComponent(program.id)}`;
                          return (
                            <Link
                              key={program.id}
                              href={href}
                              onClick={onClose}
                              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary/[0.04] dark:border-white/15 dark:bg-[#111115] dark:text-slate-100 dark:hover:border-accent/60 dark:hover:text-accent"
                            >
                              <span>{program.title}</span>
                              <ArrowRight className="h-3 w-3 shrink-0 opacity-70" />
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {matchedReviews.length > 0 && avgRating ? (
                    <div
                      className={cn(
                        "space-y-3",
                        assignedPrograms.length > 0
                          ? "border-t border-slate-300/70 pt-3.5 dark:border-white/10"
                          : ""
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900 ring-1 ring-amber-300/80 dark:bg-accent/15 dark:text-accent dark:ring-0">
                            <Star
                              className="h-3 w-3 text-amber-500 dark:text-accent"
                              fill="currentColor"
                            />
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

                      <div
                        ref={reviewsScrollRef}
                        onScroll={handleReviewsScroll}
                        className="relative flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                      >
                        {matchedReviews.map((review) => {
                          const initial =
                            review.authorName?.trim().charAt(0).toUpperCase() ||
                            "S";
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
                                    {review.location
                                      ? ` · ${review.location}`
                                      : ""}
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

                      {matchedReviews.length > 1 ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {matchedReviews.map((review, idx) => (
                              <button
                                key={`tm-rev-dot-${review.id}`}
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
                  ) : null}
                </div>
              ) : null}

              {/* Optional Direct Contact Pills (only when explicitly enabled by admin) */}
              {hasDirectPhone || hasDirectEmail ? (
                <div className="flex flex-wrap items-center gap-2">
                  {hasDirectPhone ? (
                    <a
                      href={`tel:${phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-[#16161c] dark:text-slate-200 dark:hover:border-accent"
                    >
                      <Phone className="h-3.5 w-3.5 text-primary dark:text-accent" />
                      <span>{phone}</span>
                    </a>
                  ) : null}
                  {hasDirectEmail ? (
                    <a
                      href={`mailto:${email}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-[#16161c] dark:text-slate-200 dark:hover:border-accent"
                    >
                      <Mail className="h-3.5 w-3.5 text-primary dark:text-accent" />
                      <span className="break-all">{email}</span>
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Zone 3: Pinned Bottom Action Footer */}
            <div className="shrink-0 space-y-2.5 border-t border-slate-200/95 bg-white px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-16px_rgba(0,40,85,0.16)] dark:border-white/10 dark:bg-[#09090b]/95 dark:shadow-none sm:px-6 sm:pb-4 sm:pt-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href={requestHref}
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2.5 text-center text-xs font-extrabold text-primary transition hover:bg-accent-light sm:text-sm"
                >
                  <span className="sm:hidden">Request Tutor</span>
                  <span className="hidden sm:inline">Request This Tutor</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                </Link>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2.5 text-center text-xs font-bold text-white transition hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 sm:text-sm"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span>WhatsApp Inquiry</span>
                </a>
              </div>

              {canStep ? (
                <div className="flex items-center justify-between pt-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={onPrev}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 transition hover:bg-slate-100 hover:text-primary dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev Tutor</span>
                  </button>
                  <span>
                    {(currentIndex ?? 0) + 1} of {totalCount}
                  </span>
                  <button
                    type="button"
                    onClick={onNext}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 transition hover:bg-slate-100 hover:text-primary dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <span>Next Tutor</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
            </div>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
