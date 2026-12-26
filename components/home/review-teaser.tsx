"use client";

import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, Star } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { useMemo, useRef, useState } from "react";
import { ReviewCard } from "@/components/reviews/review-card";
import { ReviewModal } from "@/components/reviews/review-modal";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { useReviewsData } from "@/hooks/use-reviews-data";
import type { ReviewItem } from "@/lib/reviews";

interface ReviewTeaserProps {
  initialReviews?: ReviewItem[];
}

export function ReviewTeaser({ initialReviews }: ReviewTeaserProps = {}) {
  const shouldReduceMotion = useReducedMotion();
  const { featuredReviews, loading } = useReviewsData(initialReviews);
  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const teaserItems = useMemo(() => featuredReviews.slice(0, 3), [featuredReviews]);
  const safeIndex =
    teaserItems.length > 0 ? activeIndex % teaserItems.length : 0;
  const currentReview = teaserItems[safeIndex] ?? null;

  const handlePrev = () => {
    if (teaserItems.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + teaserItems.length) % teaserItems.length);
  };

  const handleNext = () => {
    if (teaserItems.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % teaserItems.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || teaserItems.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 36) return;
    if (delta < 0) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  return (
    <section
      id="reviews"
      className="scroll-mt-20 bg-transparent py-10 sm:py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <m.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-5 flex items-end justify-between gap-3 sm:mb-8 lg:mb-12"
        >
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
              Parent &amp; Student Feedback
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-3xl lg:text-4xl">
              Trusted By Families Worldwide
            </h2>
            <p className="mt-2.5 hidden text-sm leading-relaxed text-slate-600 dark:text-stone-300 md:block md:text-base">
              Real experiences from students and parents across our Academic, IELTS, Quran,
              and digital skills programs.
            </p>
          </div>

          <Link
            href="/reviews"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-300/90 bg-white/95 px-3.5 py-1.5 text-[11px] font-bold text-primary shadow-sm transition-colors hover:border-primary hover:bg-primary hover:text-white dark:border-amber-100/15 dark:bg-[#161410]/90 dark:text-stone-200 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-primary md:px-5 md:py-2.5 md:text-xs md:shadow-none"
          >
            <span>Read All Reviews</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </m.div>

        {/* Mobile: full-width single-card editorial carousel (aligned cleanly inside px-4) */}
        <div
          className="md:hidden"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {loading && !currentReview ? (
            <div
              className="h-44 w-full animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-amber-100/10 dark:bg-[#161410]"
              aria-hidden="true"
            />
          ) : currentReview ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_24px_-16px_rgba(0,40,85,0.16)] dark:border-amber-100/15 dark:bg-[#161410]/90 dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.07)]">
                <AnimatePresence mode="wait" initial={false}>
                  <m.button
                    key={currentReview.id}
                    type="button"
                    onClick={() => setSelectedReview(currentReview)}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="flex min-h-[11.5rem] w-full flex-col p-5 text-left"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-0.5 text-amber-500"
                        aria-label={`${currentReview.rating} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={`${currentReview.id}-ms-${i}`}
                            className="h-3.5 w-3.5"
                            fill={i < currentReview.rating ? "currentColor" : "none"}
                          />
                        ))}
                      </div>
                      <span className="max-w-[58%] truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:bg-amber-200/10 dark:text-amber-200">
                        {currentReview.courseTitle || currentReview.program}
                      </span>
                    </div>

                    <p className="line-clamp-3 flex-1 text-sm leading-relaxed text-slate-700 dark:text-stone-200">
                      &ldquo;{currentReview.content}&rdquo;
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-amber-100/10">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-extrabold text-primary dark:text-[#f7f4ee]">
                            {currentReview.authorName}
                          </span>
                          {currentReview.isVerifiedGoogle || currentReview.isInvitedFamily ? (
                            <ShieldCheck
                              className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                              aria-label="Verified family"
                            />
                          ) : null}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-stone-400">
                          {currentReview.authorRole}
                          {currentReview.location ? ` · ${currentReview.location}` : ""}
                        </p>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary dark:text-accent">
                        <span>Read</span>
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </m.button>
                </AnimatePresence>
              </div>

              {teaserItems.length > 1 ? (
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5" role="tablist" aria-label="Select review">
                    {teaserItems.map((item, idx) => {
                      const active = idx === safeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Show review ${idx + 1} of ${teaserItems.length}`}
                          onClick={() => setActiveIndex(idx)}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            active
                              ? "w-6 bg-primary dark:bg-accent"
                              : "w-1.5 bg-slate-300 dark:bg-white/25"
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous review"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-primary shadow-sm transition hover:border-primary/40 dark:border-amber-100/15 dark:bg-[#161410] dark:text-stone-200"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next review"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-primary shadow-sm transition hover:border-primary/40 dark:border-amber-100/15 dark:bg-[#161410] dark:text-stone-200"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Desktop (md+): full 3-column editorial ReviewCards */}
        <div className="hidden gap-6 md:grid md:grid-cols-3">
          {loading && teaserItems.length === 0
            ? Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={`review-desktop-skeleton-${idx}`}
                  className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-amber-100/10 dark:bg-[#161410]"
                  aria-hidden="true"
                />
              ))
            : teaserItems.map((review, idx) => (
                <m.div
                  key={review.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.07,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="h-full"
                >
                  <SpotlightCard className="h-full rounded-2xl">
                    <ReviewCard review={review} onReadMore={setSelectedReview} />
                  </SpotlightCard>
                </m.div>
              ))}
        </div>
      </div>

      <ReviewModal review={selectedReview} onClose={() => setSelectedReview(null)} />
    </section>
  );
}
