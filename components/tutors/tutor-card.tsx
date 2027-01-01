"use client";

import {
  ArrowRight,
  FileText,
  Globe,
  GraduationCap,
  Play,
  Star,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { TutorReviewStats } from "@/lib/tutor-reviews";
import {
  getTutorDegree,
  getTutorHref,
  getTutorImage,
  getTutorName,
  getTutorRole,
  getYouTubeEmbedUrl,
  isLeadTutor,
  type TutorMember,
} from "@/lib/tutors";
import { cn } from "@/lib/utils";

interface TutorCardProps {
  tutor: TutorMember;
  /** Show Lead/Subject pill badge (useful inside unified search results) */
  showGroupBadge?: boolean;
  /** Slightly lighter surface variant when card sits on a white section vs cool-slate section */
  surface?: "white" | "tinted";
  /** Optional verified review stats (rendered cleanly in footer slot) */
  reviewStats?: TutorReviewStats;
  /** Optional count of active programs taught by this tutor */
  programCount?: number;
  /** Optional explicit canonical href (disambiguated across full roster) */
  profileHref?: string;
}

export function TutorCard({
  tutor,
  showGroupBadge = false,
  surface = "white",
  reviewStats,
  programCount = 0,
  profileHref: explicitProfileHref,
}: TutorCardProps) {
  const name = getTutorName(tutor);
  const role = getTutorRole(tutor);
  const degree = getTutorDegree(tutor);
  const image = getTutorImage(tutor);
  const lead = isLeadTutor(tutor);
  const bio = tutor.bio?.trim() || "";
  const languages = (tutor.languages ?? []).filter(Boolean);

  const expertiseList = (tutor.expertise ?? []).filter(Boolean);
  const visibleTags = expertiseList.slice(0, 3);
  const mobileOverflow = Math.max(0, expertiseList.length - 2);
  const desktopOverflow = Math.max(0, expertiseList.length - 3);

  const hasReviews = Boolean(
    reviewStats && reviewStats.count > 0 && reviewStats.avgRating
  );
  const hasCv = Boolean(tutor.cvImages && tutor.cvImages.length > 0);
  const hasVideo = Boolean(getYouTubeEmbedUrl(tutor.introVideoUrl));
  const profileHref = explicitProfileHref ?? getTutorHref(tutor);

  return (
    <Link
      href={profileHref}
      aria-label={`View profile for ${name}`}
      className={cn(
        "group relative flex h-full min-h-[212px] flex-col overflow-hidden rounded-2xl border border-slate-300/90 p-4 transition-all duration-200 hover:border-primary/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.06)] dark:hover:border-amber-300/45 dark:hover:bg-[#1e1b16] sm:min-h-[236px] md:p-5 md:hover:-translate-y-0.5",
        surface === "tinted"
          ? "bg-[#f8fafc] shadow-[0_8px_24px_-16px_rgba(0,40,85,0.16)] hover:bg-white md:bg-white"
          : "bg-white shadow-[0_10px_28px_-16px_rgba(0,40,85,0.18)] hover:shadow-[0_18px_38px_-16px_rgba(0,40,85,0.24)]"
      )}
    >
      {/* Subtle top hover accent bar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary via-accent to-primary opacity-0 transition-opacity duration-200 group-hover:opacity-100"
      />

      {/* Top Identity Row — Clean Top-Right Rating Pill */}
      <div className="flex min-w-0 items-start gap-3.5">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-slate-200/90 transition group-hover:ring-accent/70 dark:ring-white/15 sm:h-14 sm:w-14">
          <Image
            src={image}
            alt={name}
            fill
            className="object-cover"
            sizes="56px"
          />
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          {showGroupBadge ? (
            <span
              className={cn(
                "mb-0.5 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                lead
                  ? "bg-amber-100 text-amber-900 dark:bg-accent/15 dark:text-accent"
                  : "bg-blue-100/90 text-blue-900 dark:bg-blue-500/15 dark:text-blue-300"
              )}
            >
              {lead ? "Lead Tutor" : "Subject Tutor"}
            </span>
          ) : null}

          <h3 className="truncate font-display text-[15px] font-extrabold leading-tight text-primary transition-colors group-hover:text-primary-light dark:text-white dark:group-hover:text-accent md:text-base">
            {name}
          </h3>
          <p className="mt-0.5 truncate text-[11px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
            {role}
          </p>
        </div>

        {hasReviews && reviewStats ? (
          <span
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-full border border-amber-300/75 bg-amber-50 px-2 py-0.5 text-[11px] font-extrabold text-amber-900 dark:border-accent/30 dark:bg-accent/10 dark:text-accent"
            title={`${reviewStats.avgRating?.toFixed(1)} rating from ${reviewStats.count} verified ${
              reviewStats.count === 1 ? "review" : "reviews"
            }`}
          >
            <Star className="h-3 w-3 fill-amber-500 text-amber-500 dark:fill-accent dark:text-accent" />
            <span>{reviewStats.avgRating?.toFixed(1)}</span>
          </span>
        ) : null}
      </div>

      {/* Preview Body: Degree (+ Languages on wider screens), 2-Line Bio, Single-Row Mobile Tags */}
      <div className="mt-3 flex flex-1 flex-col gap-2.5 border-t border-slate-200/80 pt-3 dark:border-white/10 md:mt-4 md:gap-3 md:pt-3.5">
        {/* Quiet Credential Strip (No Experience Shown) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <GraduationCap className="h-3.5 w-3.5 shrink-0 text-primary/80 dark:text-accent" />
            <span className="truncate">{degree}</span>
          </span>

          {languages.length > 0 ? (
            <span className="hidden min-w-0 items-center gap-1.5 text-slate-600 dark:text-slate-400 sm:inline-flex">
              <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
              <span className="truncate">{languages.join(", ")}</span>
            </span>
          ) : null}
        </div>

        {/* 2-Line Bio Excerpt (Only shown when real bio exists) */}
        {bio ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300/90">
            {bio}
          </p>
        ) : null}

        {/* Expertise Tags — 2 +N on mobile for single-row uniformity, 3 +N on sm+ */}
        {visibleTags.length > 0 ? (
          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-0.5">
            {visibleTags.map((tag, idx) => (
              <span
                key={tag}
                className={cn(
                  "rounded-full border border-slate-200/90 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200",
                  idx === 2 ? "hidden sm:inline-flex" : "inline-flex"
                )}
              >
                {tag}
              </span>
            ))}
            {mobileOverflow > 0 ? (
              <span className="inline-flex rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-accent-dark dark:text-accent sm:hidden">
                +{mobileOverflow}
              </span>
            ) : null}
            {desktopOverflow > 0 ? (
              <span className="hidden rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-accent-dark dark:text-accent sm:inline-flex">
                +{desktopOverflow}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Minimal Editorial Footer — Quiet Proof Slot (Left) + Subtle View profile → (Right) */}
      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
        <div className="flex min-w-0 items-center gap-1.5">
          {hasCv ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
              <FileText className="h-2.5 w-2.5 text-primary dark:text-accent" />
              <span>CV</span>
            </span>
          ) : null}

          {hasVideo ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
              <Play className="h-2.5 w-2.5 fill-current text-primary dark:text-accent" />
              <span>Intro</span>
            </span>
          ) : null}

          {!hasCv && !hasVideo && programCount > 0 ? (
            <span className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {programCount} {programCount === 1 ? "program" : "programs"}
            </span>
          ) : null}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary/85 transition-colors group-hover:text-primary dark:text-slate-300 dark:group-hover:text-accent">
          <span>View profile</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
