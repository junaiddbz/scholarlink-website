"use client";

import { ArrowRight, ShieldCheck, Star } from "lucide-react";
import type { ReviewItem } from "@/lib/reviews";

interface ReviewCardProps {
  review: ReviewItem;
  onReadMore?: (review: ReviewItem) => void;
}

function formatMonthYear(iso?: string) {
  if (!iso) {
    return null;
  }
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) {
    return null;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(new Date(ms));
}

export function ReviewCard({ review, onReadMore }: ReviewCardProps) {
  const hasMedia = Boolean(review.mediaUrl && review.mediaType !== "none");
  const courseLabel = review.courseTitle || review.program;
  const postedLabel = formatMonthYear(review.createdAt);
  const roleShort = review.authorRole.toLowerCase().includes("parent")
    ? "Parent"
    : review.authorRole.toLowerCase().includes("student")
    ? "Student"
    : null;

  const isGoogleVerified = Boolean(review.isInvitedFamily || review.isVerifiedGoogle);
  const verifiedBadgeText = isGoogleVerified
    ? roleShort
      ? `Google Verified ${roleShort}`
      : "Google Verified"
    : null;

  const verifiedTooltip =
    "Signed in with Google and confirmed by Scholarlink";

  const metaParts = [
    review.authorRole,
    review.location?.trim() || null,
    postedLabel,
  ].filter(Boolean);

  return (
    <article
      onClick={onReadMore ? () => onReadMore(review) : undefined}
      role={onReadMore ? "button" : undefined}
      tabIndex={onReadMore ? 0 : undefined}
      onKeyDown={
        onReadMore
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onReadMore(review);
              }
            }
          : undefined
      }
      className={`group flex h-full flex-col rounded-xl border border-slate-300/85 bg-white p-4 shadow-[0_10px_28px_-16px_rgba(0,40,85,0.18)] transition-[transform,border-color,background-color,box-shadow] duration-200 hover:border-primary/45 hover:shadow-[0_18px_38px_-16px_rgba(0,40,85,0.24)] dark:border-amber-100/15 dark:bg-[#161410]/90 dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.07)] dark:hover:border-amber-300/45 dark:hover:bg-[#1d1a14] md:rounded-2xl md:p-6 md:hover:-translate-y-0.5 ${
        onReadMore ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" : ""
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 md:mb-3">
        <div
          className="flex items-center gap-0.5 text-amber-500"
          aria-label={`Program rating ${review.rating} out of 5 stars`}
        >
          {Array.from({ length: 5 }).map((_, index) => (
            <Star
              key={`${review.id}-star-${index}`}
              className="h-3.5 w-3.5 md:h-4 md:w-4"
              fill={index < review.rating ? "currentColor" : "none"}
            />
          ))}
        </div>
        <span className="truncate rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-dark dark:text-accent md:py-1 md:text-[11px]">
          {courseLabel}
        </span>
      </div>

      {/* Optional Mentor + Teacher Rating Row */}
      {review.teacherName ? (
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-semibold text-slate-600 dark:text-stone-300">
            Mentor: <strong className="text-primary dark:text-[#f7f4ee]">{review.teacherName}</strong>
          </span>
          {review.teacherRating ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
              <Star className="h-2.5 w-2.5 fill-current" />
              {review.teacherRating}/5
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="flex-1">
        <p className="line-clamp-3 text-xs leading-relaxed text-slate-700 dark:text-stone-300 md:line-clamp-4 md:text-sm">
          &ldquo;{review.content}&rdquo;
        </p>

        {hasMedia ? (
          <p className="mt-2.5 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary dark:bg-accent/15 dark:text-accent md:mt-3 md:py-1 md:text-[11px]">
            {review.mediaType === "video" ? "Includes Video" : "Includes Photo"}
          </p>
        ) : null}
      </div>

      <div className="mt-3.5 flex items-end justify-between gap-3 border-t border-primary/10 pt-3 dark:border-amber-100/10 md:mt-5 md:pt-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-xs font-black text-primary dark:text-[#f7f4ee] md:text-sm">
              {review.authorName}
            </p>
            {verifiedBadgeText ? (
              <span
                title={verifiedTooltip}
                className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold tracking-wide text-emerald-700 dark:text-emerald-300"
              >
                <ShieldCheck className="h-2.5 w-2.5" />
                <span>{verifiedBadgeText}</span>
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-600 dark:text-stone-400">
            {metaParts.join(" • ")}
          </p>
          {review.publicEmail ? (
            <p className="mt-0.5 truncate text-[10px] font-medium text-slate-400 dark:text-stone-500">
              {review.publicEmail}
            </p>
          ) : null}
        </div>

        {onReadMore ? (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary/85 transition-colors group-hover:text-primary dark:text-stone-300 dark:group-hover:text-accent">
            <span>Read full</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        ) : null}
      </div>
    </article>
  );
}
