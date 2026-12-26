"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Maximize2,
  X,
} from "lucide-react";
import { acquireScrollLock } from "@/lib/scroll-lock";
import type { TutorCvImage } from "@/lib/tutors";
import { cn } from "@/lib/utils";

interface TutorCvViewerProps {
  tutorName: string;
  cvImages: TutorCvImage[];
}

export function TutorCvViewer({ tutorName, cvImages }: TutorCvViewerProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const isOpen = activeIndex !== null;

  useEffect(() => {
    if (!isOpen) return;
    const release = acquireScrollLock();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveIndex(null);
      } else if (event.key === "ArrowRight" && cvImages.length > 1) {
        setActiveIndex((prev) =>
          prev === null ? 0 : (prev + 1) % cvImages.length
        );
      } else if (event.key === "ArrowLeft" && cvImages.length > 1) {
        setActiveIndex((prev) =>
          prev === null ? 0 : (prev - 1 + cvImages.length) % cvImages.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      release();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [cvImages.length, isOpen]);

  if (!cvImages.length) {
    return null;
  }

  const activeImage =
    activeIndex !== null ? cvImages[activeIndex] ?? cvImages[0] : null;

  return (
    <>
      <div className="rounded-2xl border border-slate-300/80 bg-white p-4 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
              Resume
            </p>
            <h2 className="mt-0.5 font-display text-base font-extrabold text-primary dark:text-white sm:text-lg">
              Curriculum Vitae
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setActiveIndex(0)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-[#f4f7fb] px-3 py-1.5 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary hover:text-white dark:border-white/15 dark:bg-white/5 dark:text-slate-100 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-primary"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>View Full CV</span>
          </button>
        </div>

        {/* Compact Thumbnail Strip — Minimal vertical footprint, click to expand */}
        <div
          className={cn(
            "mt-3 grid gap-2.5",
            cvImages.length > 1 ? "grid-cols-2" : "grid-cols-1"
          )}
        >
          {cvImages.map((item, idx) => (
            <button
              key={`${item.url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className="group relative flex h-32 w-full overflow-hidden rounded-xl border border-slate-300/85 bg-[#f4f7fb] text-left transition hover:border-primary/60 dark:border-white/15 dark:bg-[#18181f] dark:hover:border-accent/60 sm:h-40"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.label || `${tutorName} CV page ${idx + 1}`}
                loading="lazy"
                className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent px-3 pb-2.5 pt-8 text-white">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <FileText className="h-3.5 w-3.5 text-accent" />
                  <span>{item.label || `CV Page ${idx + 1}`}</span>
                </span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold backdrop-blur-sm">
                  Tap to zoom
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Full-Screen Zoomable Lightbox Modal */}
      {isOpen && activeImage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${tutorName} Curriculum Vitae`}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-[80] flex flex-col bg-slate-950/90 backdrop-blur-sm"
        >
          {/* Top Bar */}
          <div
            onClick={(event) => event.stopPropagation()}
            className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-slate-950/95 px-4 py-3 text-white sm:px-6"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <FileText className="h-4 w-4 shrink-0 text-accent" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold sm:text-sm">
                  {tutorName} — {activeImage.label || `CV Page ${(activeIndex ?? 0) + 1}`}
                </p>
                {cvImages.length > 1 ? (
                  <p className="text-[11px] text-slate-400">
                    Page {(activeIndex ?? 0) + 1} of {cvImages.length}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {cvImages.length > 1 ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev - 1 + cvImages.length) % cvImages.length
                      )
                    }
                    aria-label="Previous CV page"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) =>
                        prev === null ? 0 : (prev + 1) % cvImages.length
                      )
                    }
                    aria-label="Next CV page"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              <a
                href={activeImage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 text-xs font-bold text-white transition hover:border-accent hover:text-accent"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Open Original</span>
              </a>

              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close CV viewer"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Scrollable High-Res Canvas */}
          <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-8">
            <div
              onClick={(event) => event.stopPropagation()}
              className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-white/15 bg-white shadow-2xl"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeImage.url}
                alt={activeImage.label || `${tutorName} CV`}
                className="h-auto w-full object-contain"
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
