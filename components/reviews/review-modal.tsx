"use client";

import { useEffect } from "react";
import { AnimatePresence, m } from "framer-motion";
import { ExternalLink, ShieldCheck, Star, X } from "lucide-react";
import Image from "next/image";
import type { ReviewItem } from "@/lib/reviews";
import { acquireScrollLock } from "@/lib/scroll-lock";

interface ReviewModalProps {
  review: ReviewItem | null;
  onClose: () => void;
}

function getSafeMediaUrl(value?: string | null) {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function getYouTubeVideoId(value: string) {
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    let candidate: string | null = null;

    if (host === "youtu.be") {
      candidate = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (parsed.pathname === "/watch") {
        candidate = parsed.searchParams.get("v");
      } else if (parsed.pathname.startsWith("/embed/")) {
        candidate = parsed.pathname.split("/").filter(Boolean)[1] ?? null;
      } else if (parsed.pathname.startsWith("/shorts/")) {
        candidate = parsed.pathname.split("/").filter(Boolean)[1] ?? null;
      }
    }

    if (!candidate) {
      return null;
    }

    const normalized = candidate.trim();
    return /^[A-Za-z0-9_-]{11}$/.test(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

function formatReviewDate(iso?: string) {
  if (!iso) {
    return null;
  }
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) {
    return null;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(ms));
}

export function ReviewModal({ review, onClose }: ReviewModalProps) {
  const mediaUrl = getSafeMediaUrl(review?.mediaUrl);
  const hasMedia = Boolean(review && mediaUrl && review.mediaType !== "none");
  const youtubeVideoId =
    review?.mediaType === "video" && mediaUrl ? getYouTubeVideoId(mediaUrl) : null;
  const youtubeEmbedUrl = youtubeVideoId
    ? `https://www.youtube-nocookie.com/embed/${youtubeVideoId}`
    : null;

  const isOpen = Boolean(review);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const releaseScrollLock = acquireScrollLock();
    document.body.classList.add("course-modal-open");
    window.dispatchEvent(new CustomEvent("course-modal-state", { detail: { open: true } }));

    return () => {
      releaseScrollLock();
      document.body.classList.remove("course-modal-open");
      window.dispatchEvent(new CustomEvent("course-modal-state", { detail: { open: false } }));
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {review ? (
        <m.div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 backdrop-blur-0 sm:items-center sm:p-6 sm:backdrop-blur-sm lg:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <m.div
            className="modal-panel flex w-full max-h-[92vh] max-w-2xl flex-col overflow-hidden rounded-t-[1.5rem] sm:max-h-[90vh] sm:rounded-[1.75rem]"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 34, mass: 0.8 }}
            style={{ willChange: "transform, opacity" }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="z-10 flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0d0d10] sm:p-7">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-accent-dark dark:text-accent">
                    {review.authorRole} Feedback
                  </p>
                  {review.isInvitedFamily || review.isVerifiedGoogle ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                      <ShieldCheck className="h-3 w-3" />
                      <span>
                        {review.authorRole.toLowerCase().includes("parent")
                          ? "Google Verified Parent"
                          : review.authorRole.toLowerCase().includes("student")
                          ? "Google Verified Student"
                          : "Google Verified"}
                      </span>
                    </span>
                  ) : null}
                </div>
                <h3 className="text-xl font-black text-primary dark:text-white sm:text-2xl">
                  {review.authorName}
                </h3>
                <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:text-sm">
                  {[review.authorRole, review.location?.trim() || null, formatReviewDate(review.createdAt)]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
                {review.publicEmail ? (
                  <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {review.publicEmail}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-slate-50 text-slate-700 hover:border-primary hover:bg-slate-100 dark:border-white/20 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                aria-label="Close review modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-[#f4f7fb] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:bg-[#141419] sm:p-7 sm:pb-7">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  {review.teacherRating ? (
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Program Rating
                    </p>
                  ) : null}
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={`${review.id}-modal-star-${index}`}
                        className="h-5 w-5"
                        fill={index < review.rating ? "currentColor" : "none"}
                      />
                    ))}
                  </div>
                </div>

                {review.teacherRating ? (
                  <div className="border-l border-slate-200 pl-4 dark:border-white/10">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Teacher Rating
                    </p>
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={`${review.id}-modal-tstar-${index}`}
                          className="h-5 w-5"
                          fill={index < (review.teacherRating ?? 0) ? "currentColor" : "none"}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <p className="rounded-xl border border-slate-300/80 bg-white p-4 text-sm leading-relaxed text-slate-800 shadow-sm dark:border-white/10 dark:bg-[#1c1c24] dark:text-slate-200 dark:shadow-none">
                {review.content}
              </p>

              {hasMedia ? (
                <div className="overflow-hidden rounded-xl border border-primary/15 bg-slate-50/80 dark:border-white/10 dark:bg-[#09090b]">
                  <div className="flex items-center justify-between border-b border-primary/10 px-4 py-2 dark:border-white/10">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {review.mediaType === "video"
                        ? youtubeEmbedUrl
                          ? "YouTube Testimonial"
                          : "Video Testimonial"
                        : "Photo Testimonial"}
                    </p>
                    <a
                      href={mediaUrl ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary-light dark:text-accent"
                    >
                      Open Media <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  {review.mediaType === "video" && youtubeEmbedUrl ? (
                    <div className="aspect-video w-full bg-black">
                      <iframe
                        src={youtubeEmbedUrl}
                        title={`Video testimonial by ${review.authorName}`}
                        className="h-full w-full"
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    </div>
                  ) : review.mediaType === "video" ? (
                    <video
                      controls
                      preload="metadata"
                      className="max-h-[22rem] w-full bg-black"
                    >
                      <source src={mediaUrl ?? undefined} />
                      Your browser does not support embedded video playback.
                    </video>
                  ) : mediaUrl ? (
                    <Image
                      src={mediaUrl}
                      alt={`Review media shared by ${review.authorName}`}
                      width={1200}
                      height={800}
                      unoptimized
                      className="max-h-[26rem] w-full object-cover"
                    />
                  ) : null}
                </div>
              ) : null}

              <div
                className={`grid grid-cols-1 gap-3 ${
                  review.teacherName ? "sm:grid-cols-3" : "sm:grid-cols-2"
                }`}
              >
                <div className="rounded-xl border border-slate-300/80 bg-white p-4 dark:border-white/10 dark:bg-[#1c1c24]">
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                    Course / Program
                  </p>
                  <p className="text-sm font-semibold text-primary dark:text-white">
                    {review.courseTitle || review.program}
                  </p>
                </div>

                {review.teacherName ? (
                  <div className="rounded-xl border border-slate-300/80 bg-white p-4 dark:border-white/10 dark:bg-[#1c1c24]">
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                      Teacher / Mentor
                    </p>
                    <p className="text-sm font-semibold text-primary dark:text-white">
                      {review.teacherName}
                    </p>
                  </div>
                ) : null}

                <div className="rounded-xl border border-slate-300/80 bg-white p-4 dark:border-white/10 dark:bg-[#1c1c24]">
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                    Verification
                  </p>
                  <p className="text-sm font-semibold text-primary dark:text-white">
                    {review.source === "google"
                      ? "Google Business Review"
                      : review.isInvitedFamily ||
                        review.isVerifiedGoogle ||
                        review.source === "submitted"
                      ? "Google-Verified & Admin Confirmed"
                      : "Verified Testimonial"}
                  </p>
                </div>
              </div>
            </div>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
