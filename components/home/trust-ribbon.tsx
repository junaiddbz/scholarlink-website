"use client";

import { Globe2 } from "lucide-react";

const TRUST_ITEMS = [
  "50+ Nationalities Taught",
  "Cambridge IGCSE & O Levels",
  "A Levels & IB Diploma",
  "UK GCSE & US Curriculum",
  "1-on-1 Live Mentorship",
  "GCC · UK · Canada · USA",
  "Vetted Subject Specialists",
  "Free Trial Demo Class",
];

/**
 * Whisper-quiet kinetic trust ribbon bridging the Hero into the rest of the homepage.
 * Seamless CSS marquee that pauses on hover and disables cleanly under reduced motion.
 */
export function TrustRibbon() {
  return (
    <div
      aria-label="Global curricula and reach"
      className="trust-marquee-group relative overflow-hidden border-b border-slate-300/60 bg-white/70 py-2.5 dark:border-amber-100/10 dark:bg-[#14120e]/80 sm:py-3"
    >
      {/* Left & Right edge fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#eaf0f8] to-transparent dark:from-[#0b0a08] sm:w-24"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#eaf0f8] to-transparent dark:from-[#0b0a08] sm:w-24"
      />

      <div className="trust-marquee-track items-center">
        {[0, 1].map((dupIndex) => (
          <div
            key={`ribbon-set-${dupIndex}`}
            aria-hidden={dupIndex === 1}
            className="flex shrink-0 items-center gap-6 pr-6 sm:gap-9 sm:pr-9"
          >
            {TRUST_ITEMS.map((item) => (
              <div
                key={`${dupIndex}-${item}`}
                className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[11px] font-bold tracking-[0.04em] text-primary/80 dark:text-stone-300 sm:text-xs"
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent/20 text-accent-dark dark:bg-accent/15 dark:text-accent">
                  <Globe2 className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
