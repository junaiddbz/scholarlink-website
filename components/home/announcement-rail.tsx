"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Pin,
} from "lucide-react";
import { useAnnouncementsData } from "@/hooks/use-announcements-data";
import {
  getAnnouncementCtaButtonClasses,
  isWhatsappDestination,
} from "@/components/admin/announcement-cta-builder";
import type { AnnouncementItem } from "@/lib/announcements";

function isExternalHref(href: string) {
  return /^https?:\/\//i.test(href);
}

function cleanDisplayTitle(title: string) {
  return title.replace(/^[\s📢📣🔔✨📌]+/u, "").trim() || title.trim();
}

function formatPostedDate(isoDate?: string | null) {
  if (!isoDate) {
    return null;
  }
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) {
    return null;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(timestamp));
}

const COLLAPSED_BODY_HEIGHT_MOBILE = 40; // 2 lines at 20px line-height
const COLLAPSED_BODY_HEIGHT_DESKTOP = 44; // 2 lines at 22px line-height
const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type AnnouncementRailProps = {
  sectionId?: string;
  className?: string;
  initialAnnouncements?: AnnouncementItem[];
};

export function AnnouncementRail({
  sectionId = "announcements",
  className = "",
  initialAnnouncements,
}: AnnouncementRailProps = {}) {
  const { rotatingAnnouncements } = useAnnouncementsData(initialAnnouncements);
  const shouldReduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isHeightSettled, setIsHeightSettled] = useState(true);
  const [isDesktop, setIsDesktop] = useState(true);
  const [fullBodyHeight, setFullBodyHeight] = useState(COLLAPSED_BODY_HEIGHT_DESKTOP);
  const [messageHeight, setMessageHeight] = useState(COLLAPSED_BODY_HEIGHT_DESKTOP);
  const [contentNode, setContentNode] = useState<HTMLDivElement | null>(null);
  const [messageNode, setMessageNode] = useState<HTMLParagraphElement | null>(null);
  const contentRef = useCallback((node: HTMLDivElement | null) => {
    setContentNode(node);
  }, []);
  const messageRef = useCallback((node: HTMLParagraphElement | null) => {
    setMessageNode(node);
  }, []);

  const items = useMemo(() => rotatingAnnouncements.slice(0, 5), [rotatingAnnouncements]);
  const activeItem = items[activeIndex] ?? null;

  useEffect(() => {
    const updateBreakpoint = () => {
      setIsDesktop(window.innerWidth >= 640);
    };
    updateBreakpoint();
    window.addEventListener("resize", updateBreakpoint);
    return () => window.removeEventListener("resize", updateBreakpoint);
  }, []);

  useEffect(() => {
    if (activeIndex < items.length) {
      return;
    }
    setActiveIndex(0);
    setIsExpanded(false);
  }, [activeIndex, items.length]);

  useEffect(() => {
    if (items.length < 2 || isPaused || isExpanded || shouldReduceMotion) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % items.length);
    }, 7500);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isExpanded, isPaused, items.length, shouldReduceMotion]);

  const collapsedHeight = isDesktop
    ? COLLAPSED_BODY_HEIGHT_DESKTOP
    : COLLAPSED_BODY_HEIGHT_MOBILE;

  useLayoutEffect(() => {
    if (!contentNode) {
      return;
    }

    const measure = () => {
      setFullBodyHeight(Math.max(contentNode.scrollHeight, collapsedHeight));
      if (messageNode) {
        setMessageHeight(Math.max(messageNode.scrollHeight, collapsedHeight));
      }
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(measure);
    observer.observe(contentNode);
    if (messageNode) {
      observer.observe(messageNode);
    }
    return () => observer.disconnect();
  }, [contentNode, messageNode, activeItem?.id, activeItem?.message, collapsedHeight]);

  if (!activeItem) {
    return null;
  }

  const displayTitle = cleanDisplayTitle(activeItem.title);
  const postedIso = activeItem.publishAt ?? activeItem.createdAt ?? activeItem.updatedAt ?? null;
  const postedDateLabel = formatPostedDate(postedIso);
  const canExpand =
    messageHeight > collapsedHeight + 4 ||
    activeItem.message.includes("\n") ||
    activeItem.message.length > 130;

  const selectIndex = (nextIndex: number) => {
    if (nextIndex === activeIndex) {
      return;
    }
    setActiveIndex(nextIndex);
  };

  const goPrev = () => {
    selectIndex((activeIndex - 1 + items.length) % items.length);
  };

  const goNext = () => {
    selectIndex((activeIndex + 1) % items.length);
  };

  const fallbackWhatsappHref = `https://wa.me/923310207775?text=${encodeURIComponent(
    `Hello Scholarlink, I saw your announcement "${displayTitle}" and would like more details.`
  )}`;

  const hasCustomCta = Boolean(activeItem.ctaLabel && activeItem.ctaHref);
  const resolvedCtaStyle = hasCustomCta
    ? activeItem.ctaStyle ||
      (isWhatsappDestination(activeItem.ctaHref) ? "whatsapp" : "primary")
    : "accent";
  const ctaUsesWhatsappIcon =
    !hasCustomCta ||
    resolvedCtaStyle === "whatsapp" ||
    isWhatsappDestination(activeItem.ctaHref);
  const ctaButtonClasses = getAnnouncementCtaButtonClasses(resolvedCtaStyle);
  const targetBodyHeight = isExpanded || !canExpand ? fullBodyHeight : collapsedHeight;

  return (
    <section
      id={sectionId}
      aria-label="Latest academy announcements"
      className={`border-b border-slate-300/45 bg-transparent py-4 dark:border-amber-100/10 sm:py-5 ${className}`.trim()}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget as Node | null;
        if (!event.currentTarget.contains(nextTarget)) {
          setIsPaused(false);
        }
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-slate-300/80 bg-white/95 shadow-[0_14px_34px_-24px_rgba(0,40,85,0.22)] transition-colors dark:border-amber-100/15 dark:bg-[#161410]/90 dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.07)]">
          {/* Signature left golden accent bar */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-accent via-accent to-amber-300"
            aria-hidden="true"
          />

          <div className="flex flex-col gap-3 py-3.5 pl-4 pr-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:py-4 sm:pl-6 sm:pr-5">
            {/* Content Column — locked vertical metrics when collapsed so switching never jitters */}
            <div className="min-w-0 flex-1" aria-live="polite">
              {/* Fixed-height badge & date row */}
              <div className="mb-1.5 flex h-5 items-center gap-2 overflow-hidden">
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary dark:bg-accent/15 dark:text-accent">
                  {activeItem.isPinned ? (
                    <Pin className="h-2.5 w-2.5" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                  )}
                  <span>{activeItem.isPinned ? "Pinned Notice" : "Academy Update"}</span>
                </span>

                {postedDateLabel ? (
                  <time
                    dateTime={postedIso ?? undefined}
                    className="truncate text-[11px] font-medium text-slate-500 dark:text-stone-400"
                  >
                    {postedDateLabel}
                  </time>
                ) : null}

                {items.length > 1 ? (
                  <>
                    {postedDateLabel ? (
                      <span className="text-[11px] text-slate-300 dark:text-slate-600" aria-hidden="true">
                        •
                      </span>
                    ) : null}
                    <span className="shrink-0 text-[11px] font-semibold tabular-nums text-slate-400 dark:text-stone-500">
                      {activeIndex + 1} / {items.length}
                    </span>
                  </>
                ) : null}
              </div>

              {/* Fixed-height title slot (0px layout shift across announcements) */}
              <div className="relative h-10 overflow-hidden sm:h-6">
                <AnimatePresence mode="wait" initial={false}>
                  <m.h2
                    key={`title-${activeItem.id}`}
                    initial={shouldReduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="line-clamp-2 font-display text-sm font-extrabold leading-5 text-primary dark:text-[#f7f4ee] sm:line-clamp-1 sm:text-base sm:leading-6"
                  >
                    {displayTitle}
                  </m.h2>
                </AnimatePresence>
              </div>

              {/* Smoothly height-animated message container — clean 2-line ellipsis when collapsed (zero uneven fade) */}
              <m.div
                className="relative mt-1.5 overflow-hidden"
                initial={false}
                animate={{ height: targetBodyHeight }}
                onAnimationStart={() => setIsHeightSettled(false)}
                onAnimationComplete={() => setIsHeightSettled(true)}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.36, ease: SMOOTH_EASE }
                }
              >
                <AnimatePresence mode="wait" initial={false}>
                  <m.div
                    key={`body-${activeItem.id}`}
                    ref={contentRef}
                    initial={shouldReduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                  >
                    <p
                      ref={messageRef}
                      className={`whitespace-pre-line text-xs leading-[20px] text-slate-600 dark:text-stone-300 sm:text-sm sm:leading-[22px] ${
                        canExpand && !isExpanded && isHeightSettled ? "line-clamp-2" : ""
                      }`}
                    >
                      {activeItem.message}
                    </p>

                    {/* Unified Action CTA slot right beneath the announcement message */}
                    <div className="pb-0.5 pt-3.5">
                      {hasCustomCta && activeItem.ctaHref ? (
                        isExternalHref(activeItem.ctaHref) ? (
                          <a
                            href={activeItem.ctaHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition ${ctaButtonClasses}`}
                          >
                            {ctaUsesWhatsappIcon ? (
                              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                            ) : null}
                            <span>{activeItem.ctaLabel}</span>
                            {!ctaUsesWhatsappIcon ? (
                              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                            ) : null}
                          </a>
                        ) : (
                          <Link
                            href={activeItem.ctaHref}
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition ${ctaButtonClasses}`}
                          >
                            {ctaUsesWhatsappIcon ? (
                              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                            ) : null}
                            <span>{activeItem.ctaLabel}</span>
                            {!ctaUsesWhatsappIcon ? (
                              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                            ) : null}
                          </Link>
                        )
                      ) : (
                        <a
                          href={fallbackWhatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-4 py-1.5 text-xs font-bold text-primary transition hover:bg-accent-light"
                        >
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>Inquire on WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </m.div>
                </AnimatePresence>
              </m.div>
            </div>

            {/* Right Controls Column — fixed steady position so buttons never jump or wrap */}
            <div className="flex shrink-0 items-center justify-between gap-2.5 border-t border-slate-100 pt-2.5 dark:border-amber-100/10 sm:flex-col sm:items-end sm:justify-start sm:gap-3 sm:border-t-0 sm:pt-0.5">
              {/* Expand / Collapse Toggle */}
              <div className="flex items-center gap-2">
                {canExpand ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isExpanded && contentNode) {
                        setFullBodyHeight(Math.max(contentNode.scrollHeight, collapsedHeight));
                      }
                      setIsExpanded((prev) => !prev);
                    }}
                    aria-expanded={isExpanded}
                    className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-primary transition hover:border-primary/40 hover:bg-white dark:border-amber-100/15 dark:bg-[#1e1b16]/80 dark:text-stone-200 dark:hover:border-amber-300/50 dark:hover:text-accent"
                  >
                    <span>{isExpanded ? "Show Less" : "Read Full"}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${
                        isExpanded ? "rotate-180" : "rotate-0"
                      }`}
                    />
                  </button>
                ) : null}
              </div>

              {/* Navigation Arrows + Pill Indicators */}
              {items.length > 1 ? (
                <div className="flex items-center gap-2">
                  <div
                    className="flex items-center gap-1.5"
                    role="tablist"
                    aria-label="Select announcement"
                  >
                    {items.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === activeIndex}
                        aria-label={`Show announcement ${idx + 1}`}
                        onClick={() => selectIndex(idx)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          idx === activeIndex
                            ? "w-5 bg-accent"
                            : "w-1.5 bg-slate-300 hover:bg-slate-400 dark:bg-white/20 dark:hover:bg-white/40"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-primary/40 hover:text-primary dark:border-amber-100/15 dark:bg-[#1e1b16]/80 dark:text-stone-300 dark:hover:border-amber-300/50 dark:hover:text-accent"
                      onClick={goPrev}
                      aria-label="Show previous announcement"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-primary/40 hover:text-primary dark:border-amber-100/15 dark:bg-[#1e1b16]/80 dark:text-stone-300 dark:hover:border-amber-300/50 dark:hover:text-accent"
                      onClick={goNext}
                      aria-label="Show next announcement"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
