"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, PenLine, RotateCcw } from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";
import { ReviewCard } from "@/components/reviews/review-card";
import {
  SearchableSelect,
  type SearchableOption,
} from "@/components/reviews/review-form-helpers";
import { ReviewModal } from "@/components/reviews/review-modal";
import { useReviewsData } from "@/hooks/use-reviews-data";
import type { ReviewItem } from "@/lib/reviews";
import { cn } from "@/lib/utils";

const GOOGLE_REVIEW_URL = process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() || "";

type RoleFilter = "all" | "parent" | "student" | "media";

interface ReviewsViewProps {
  initialReviews?: ReviewItem[];
}

export function ReviewsView({ initialReviews }: ReviewsViewProps = {}) {
  const { reviews, loading } = useReviewsData(initialReviews);
  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null);
  const [deepLinkHandled, setDeepLinkHandled] = useState(false);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [courseFilter, setCourseFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");

  const sortedReviews = useMemo(
    () => [...reviews].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)),
    [reviews]
  );

  const syncReviewUrl = useCallback((reviewId: string | null) => {
    if (typeof window === "undefined") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (reviewId) {
      params.set("review", reviewId);
    } else {
      params.delete("review");
    }
    const qs = params.toString();
    const target = qs ? `/reviews?${qs}` : "/reviews";
    if (`${window.location.pathname}${window.location.search}` !== target) {
      window.history.replaceState(null, "", target);
    }
  }, []);

  const handleOpenReview = useCallback(
    (review: ReviewItem) => {
      setSelectedReview(review);
      syncReviewUrl(review.id);
    },
    [syncReviewUrl]
  );

  const handleCloseReview = useCallback(() => {
    setSelectedReview(null);
    syncReviewUrl(null);
  }, [syncReviewUrl]);

  useEffect(() => {
    if (deepLinkHandled || sortedReviews.length === 0 || typeof window === "undefined") {
      return;
    }
    const requestedId = new URLSearchParams(window.location.search).get("review");
    if (!requestedId) {
      setDeepLinkHandled(true);
      return;
    }
    const matched = sortedReviews.find((item) => item.id === requestedId);
    if (matched) {
      setSelectedReview(matched);
    }
    setDeepLinkHandled(true);
  }, [deepLinkHandled, sortedReviews]);

  const courseOptions = useMemo(() => {
    const names = new Set<string>();
    for (const item of sortedReviews) {
      const label = (item.courseTitle || item.program || "").trim();
      if (label) {
        names.add(label);
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [sortedReviews]);

  const teacherOptions = useMemo(() => {
    const names = new Set<string>();
    for (const item of sortedReviews) {
      const name = (item.teacherName || "").trim();
      if (name) {
        names.add(name);
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [sortedReviews]);

  const programSelectOptions = useMemo<SearchableOption[]>(
    () => courseOptions.map((option) => ({ value: option, label: option })),
    [courseOptions]
  );

  const tutorSelectOptions = useMemo<SearchableOption[]>(
    () => teacherOptions.map((option) => ({ value: option, label: option })),
    [teacherOptions]
  );

  const counts = useMemo(() => {
    let parents = 0;
    let students = 0;
    let media = 0;
    for (const item of sortedReviews) {
      const role = item.authorRole.toLowerCase();
      if (role.includes("parent")) {
        parents += 1;
      } else if (role.includes("student")) {
        students += 1;
      }
      if (item.mediaUrl && item.mediaType !== "none") {
        media += 1;
      }
    }
    return { all: sortedReviews.length, parents, students, media };
  }, [sortedReviews]);

  const filteredReviews = useMemo(() => {
    return sortedReviews.filter((item) => {
      if (roleFilter === "parent" && !item.authorRole.toLowerCase().includes("parent")) {
        return false;
      }
      if (roleFilter === "student" && !item.authorRole.toLowerCase().includes("student")) {
        return false;
      }
      if (roleFilter === "media" && !(item.mediaUrl && item.mediaType !== "none")) {
        return false;
      }
      if (courseFilter) {
        const label = (item.courseTitle || item.program || "").trim();
        if (label !== courseFilter) {
          return false;
        }
      }
      if (teacherFilter) {
        if ((item.teacherName || "").trim() !== teacherFilter) {
          return false;
        }
      }
      return true;
    });
  }, [courseFilter, roleFilter, sortedReviews, teacherFilter]);

  const hasActiveFilters =
    roleFilter !== "all" || Boolean(courseFilter) || Boolean(teacherFilter);

  const clearAllFilters = () => {
    setRoleFilter("all");
    setCourseFilter("");
    setTeacherFilter("");
  };

  return (
    <>
      <PageBanner
        breadcrumbLabel="Reviews"
        eyebrow="Parent & Student Feedback"
        title="Trusted By Students And Parents"
        description="Verified feedback from families across our academic, Quran, language, and skill programs."
      >
        <div className="flex flex-wrap gap-3">
          <Link
            href="/leave-review"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-xs font-bold text-primary transition hover:bg-accent-light"
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>Write a Review</span>
          </Link>
          {GOOGLE_REVIEW_URL ? (
            <a
              href={GOOGLE_REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <span>Review Us on Google</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
        </div>
      </PageBanner>

      {/* Symmetrical Filter Bar — 2x2 Grid + Aligned Dropdowns on Mobile, Inline on Desktop */}
      <section className="border-b border-slate-300/80 bg-white py-3.5 dark:border-white/10 dark:bg-[#09090b] sm:py-4">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
            {/* Role Filter Chips */}
            <div
              className={cn(
                "grid gap-2 sm:flex sm:flex-wrap sm:items-center",
                counts.media > 0 ? "grid-cols-2" : "grid-cols-3"
              )}
            >
              {(
                [
                  { id: "all", label: "All Reviews", count: counts.all },
                  { id: "parent", label: "Parents", count: counts.parents },
                  { id: "student", label: "Students", count: counts.students },
                  ...(counts.media > 0
                    ? [{ id: "media" as const, label: "With Media", count: counts.media }]
                    : []),
                ] as const
              ).map((chip) => {
                const isActive = roleFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setRoleFilter(chip.id)}
                    className={cn(
                      "inline-flex min-h-[38px] items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all sm:min-h-[36px] sm:justify-center sm:rounded-full sm:px-4",
                      isActive
                        ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                        : "border-slate-300/90 bg-[#f8fafc] text-primary hover:border-primary/50 hover:bg-white dark:border-white/15 dark:bg-[#111115] dark:text-slate-100 dark:hover:border-accent/50"
                    )}
                  >
                    <span className="truncate">{chip.label}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none",
                        isActive
                          ? "bg-white/20 text-white dark:bg-primary/15 dark:text-primary"
                          : "bg-slate-200/80 text-slate-700 dark:bg-white/10 dark:text-slate-300"
                      )}
                    >
                      {chip.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Program & Tutor Comboboxes — Edge-to-Edge 2-Col Grid on Mobile */}
            {courseOptions.length > 1 || teacherOptions.length > 0 ? (
              <div
                className={cn(
                  "grid gap-2 sm:flex sm:items-center",
                  courseOptions.length > 1 && teacherOptions.length > 0
                    ? "grid-cols-2"
                    : "grid-cols-1"
                )}
              >
                {courseOptions.length > 1 ? (
                  <div className="min-w-0 sm:w-52">
                    <SearchableSelect
                      id="filter-reviews-program"
                      compact
                      align="left"
                      options={programSelectOptions}
                      value={courseFilter}
                      onChange={setCourseFilter}
                      placeholder="All Programs"
                      emptyMessage="No matching program."
                    />
                  </div>
                ) : null}

                {teacherOptions.length > 0 ? (
                  <div className="min-w-0 sm:w-48">
                    <SearchableSelect
                      id="filter-reviews-tutor"
                      compact
                      align="right"
                      options={tutorSelectOptions}
                      value={teacherFilter}
                      onChange={setTeacherFilter}
                      placeholder="All Tutors"
                      emptyMessage="No matching tutor."
                    />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {hasActiveFilters ? (
            <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
              <span>
                Showing{" "}
                <strong className="font-bold text-primary dark:text-white">
                  {filteredReviews.length}
                </strong>{" "}
                of {sortedReviews.length} reviews
              </span>
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-accent"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset filters</span>
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="bg-[#e9eff6] py-8 dark:bg-[#0b0a08] sm:py-14 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {!loading && filteredReviews.length === 0 ? (
            <div className="rounded-2xl border border-slate-300/85 bg-white p-8 text-center shadow-sm dark:border-white/15 dark:bg-[#111115] dark:shadow-none">
              <p className="text-base font-extrabold text-primary dark:text-white">
                No reviews match these filters yet
              </p>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                Clear the active filters to browse all family feedback, or be the first to share your experience.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                >
                  Show All Reviews
                </button>
                <Link
                  href="/leave-review"
                  className="rounded-full bg-accent px-5 py-2.5 text-xs font-bold text-primary transition hover:bg-accent-light"
                >
                  Write a Review
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
              {loading && sortedReviews.length === 0
                ? Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={`reviews-page-skeleton-${idx}`}
                      className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-white/10 dark:bg-[#111115]"
                      aria-hidden="true"
                    />
                  ))
                : filteredReviews.map((review) => (
                    <ReviewCard
                      key={review.id}
                      review={review}
                      onReadMore={handleOpenReview}
                    />
                  ))}
            </div>
          )}
        </div>
      </section>

      <ReviewModal review={selectedReview} onClose={handleCloseReview} />
    </>
  );
}
