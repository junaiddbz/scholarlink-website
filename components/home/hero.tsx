"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { m, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const HERO_METRICS = [
  { value: "50+", numeric: 50, suffix: "+", label: "Nationalities", shortLabel: "Nations" },
  { value: "25+", numeric: 25, suffix: "+", label: "Programs", shortLabel: "Programs" },
  { value: "5", numeric: 5, suffix: "", label: "Global Curricula", shortLabel: "Curricula" },
  { value: "1-on-1", numeric: null, suffix: "", label: "Live Mentorship", shortLabel: "Mentors" },
] as const;

function AnimatedMetricValue({
  numeric,
  suffix,
  fallback,
  reducedMotion,
}: {
  numeric: number | null;
  suffix: string;
  fallback: string;
  reducedMotion: boolean;
}) {
  const [display, setDisplay] = useState<string>(fallback);

  useEffect(() => {
    if (numeric === null || reducedMotion) {
      setDisplay(fallback);
      return;
    }

    let rafId = 0;
    const durationMs = 950;
    const startMs = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startMs) / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.max(1, Math.round(eased * numeric));
      setDisplay(`${current}${suffix}`);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(fallback);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [fallback, numeric, reducedMotion, suffix]);

  return <>{display}</>;
}

const DEFAULT_HERO_VIDEOS = ["/assets/hero/hero_bg.mp4"];
const LAST_INITIAL_VIDEO_KEY = "sl_hero_last_initial_v1";
const CROSSFADE_LEAD_SECONDS = 0.9;
const CROSSFADE_SETTLE_MS = 950;
const STANDBY_PRELOAD_DELAY_MS = 1200;

function shuffleNextCycle(videos: string[], avoidFirst?: string): string[] {
  const copy = [...videos];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (avoidFirst && copy.length > 1 && copy[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(Math.random() * (copy.length - 1));
    [copy[0], copy[swapIdx]] = [copy[swapIdx], copy[0]];
  }
  return copy;
}

interface HeroProps {
  videos?: string[];
  initialPoster?: string;
}

export function Hero({ videos, initialPoster: initialPosterProp }: HeroProps) {
  const initialPlaylist = useMemo(
    () => (videos && videos.length > 0 ? videos : DEFAULT_HERO_VIDEOS),
    [videos]
  );
  const hasMultipleVideos = initialPlaylist.length > 1;
  const initialPoster = initialPosterProp || "/assets/hero/hero_bg.webp";

  const shouldReduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRefs = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([null, null]);

  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [outgoingSlot, setOutgoingSlot] = useState<0 | 1 | null>(null);
  const [slotSources, setSlotSources] = useState<[string | null, string | null]>([
    null,
    null,
  ]);
  const [firstReady, setFirstReady] = useState(false);

  const activeSlotRef = useRef<0 | 1>(0);
  const playlistRef = useRef<string[]>(initialPlaylist);
  const playlistIndexRef = useRef(0);
  const transitioningRef = useRef(false);
  const isInViewRef = useRef(true);
  const settleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    activeSlotRef.current = activeSlot;
  }, [activeSlot]);

  // Shuffle the full hero reel on client mount (avoiding repeating the last reload's opener)
  useEffect(() => {
    if (shouldReduceMotion) {
      return;
    }

    let lastOpened: string | undefined;
    try {
      lastOpened = window.sessionStorage.getItem(LAST_INITIAL_VIDEO_KEY) ?? undefined;
    } catch {
      // Ignore storage access issues
    }

    const shuffled = hasMultipleVideos
      ? shuffleNextCycle(initialPlaylist, lastOpened)
      : [...initialPlaylist];

    playlistRef.current = shuffled;
    playlistIndexRef.current = 0;

    if (shuffled[0]) {
      try {
        window.sessionStorage.setItem(LAST_INITIAL_VIDEO_KEY, shuffled[0]);
      } catch {
        // Ignore
      }
    }

    setFirstReady(false);
    setActiveSlot(0);
    setOutgoingSlot(null);
    setSlotSources([shuffled[0] ?? "/assets/hero/hero_bg.mp4", null]);
  }, [hasMultipleVideos, initialPlaylist, shouldReduceMotion]);

  // Initial autoplay for slot 0 once its randomly chosen source is mounted
  const firstSlotSrc = slotSources[0];
  useEffect(() => {
    if (shouldReduceMotion || !firstSlotSrc) {
      return;
    }

    const firstVideo = videoRefs.current[0];
    if (!firstVideo) {
      return;
    }

    if (firstVideo.readyState >= 2) {
      setFirstReady(true);
    }

    const playPromise = firstVideo.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Autoplay blocked by browser policy; crisp WebP poster stays visible
      });
    }
  }, [firstSlotSrc, shouldReduceMotion]);

  // Defer preloading of standby video #2 until after initial clip starts & hydration settles
  useEffect(() => {
    if (!firstReady || !hasMultipleVideos || shouldReduceMotion) {
      return;
    }

    const timerId = window.setTimeout(() => {
      setSlotSources((prev) => {
        if (prev[1]) {
          return prev;
        }
        return [prev[0], playlistRef.current[1] ?? null];
      });
    }, STANDBY_PRELOAD_DELAY_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [firstReady, hasMultipleVideos, shouldReduceMotion]);

  // Pause hero video when scrolled off-screen to save battery/CPU
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || shouldReduceMotion || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        isInViewRef.current = visible;
        const currentVideo = videoRefs.current[activeSlotRef.current];
        if (!currentVideo) {
          return;
        }
        if (visible) {
          const p = currentVideo.play();
          if (p && typeof p.catch === "function") {
            p.catch(() => {});
          }
        } else {
          currentVideo.pause();
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [shouldReduceMotion]);

  // Clean up any pending settle timer on unmount
  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const triggerNextCrossfade = useCallback(
    (sourceSlot: 0 | 1) => {
      if (
        !hasMultipleVideos ||
        transitioningRef.current ||
        activeSlotRef.current !== sourceSlot ||
        !isInViewRef.current
      ) {
        return;
      }

      const nextSlot: 0 | 1 = sourceSlot === 0 ? 1 : 0;
      const incomingVideo = videoRefs.current[nextSlot];
      const outgoingVideo = videoRefs.current[sourceSlot];

      if (!incomingVideo || !incomingVideo.src) {
        // Fallback: if standby slot wasn't populated yet (e.g., very short first clip), populate it now
        const fallbackNextIdx =
          (playlistIndexRef.current + 1) % playlistRef.current.length;
        const fallbackSrc = playlistRef.current[fallbackNextIdx] ?? null;
        if (fallbackSrc) {
          setSlotSources((prev) =>
            nextSlot === 1 ? [prev[0], fallbackSrc] : [fallbackSrc, prev[1]]
          );
        }
        return;
      }

      transitioningRef.current = true;
      const currentList = playlistRef.current;
      const nextPlaylistIndex = playlistIndexRef.current + 1;

      let activeList = currentList;
      let resolvedNextIndex = nextPlaylistIndex;
      if (resolvedNextIndex >= currentList.length) {
        resolvedNextIndex = 0;
      }

      // Prepare upcoming preload src (reshuffling cleanly when a full random cycle finishes)
      let preloadIndex = resolvedNextIndex + 1;
      let nextListForPreload = activeList;
      if (preloadIndex >= activeList.length) {
        const justStartedVideo = activeList[resolvedNextIndex];
        nextListForPreload = shuffleNextCycle(activeList, justStartedVideo);
        preloadIndex = 0;
      }
      const nextPreloadSrc = nextListForPreload[preloadIndex] ?? activeList[0];

      const startDissolve = () => {
        try {
          incomingVideo.currentTime = 0;
        } catch {
          // Ignore seek errors on unbuffered streams
        }

        const playPromise = incomingVideo.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }

        if (nextListForPreload !== activeList) {
          playlistRef.current = nextListForPreload;
          playlistIndexRef.current = -1; // so next transition lands on index 0 of new shuffled cycle
        } else {
          playlistIndexRef.current = resolvedNextIndex;
        }
        activeSlotRef.current = nextSlot;
        setOutgoingSlot(sourceSlot);
        setActiveSlot(nextSlot);

        if (settleTimerRef.current !== null) {
          window.clearTimeout(settleTimerRef.current);
        }

        settleTimerRef.current = window.setTimeout(() => {
          setOutgoingSlot(null);

          if (outgoingVideo) {
            outgoingVideo.pause();
          }

          // Silently buffer the upcoming clip in the hidden standby slot
          setSlotSources((prev) => {
            if (sourceSlot === 0) {
              return prev[0] === nextPreloadSrc ? prev : [nextPreloadSrc, prev[1]];
            }
            return prev[1] === nextPreloadSrc ? prev : [prev[0], nextPreloadSrc];
          });

          transitioningRef.current = false;
        }, CROSSFADE_SETTLE_MS);
      };

      if (incomingVideo.readyState >= 2) {
        startDissolve();
      } else {
        const onReady = () => {
          incomingVideo.removeEventListener("canplay", onReady);
          startDissolve();
        };
        incomingVideo.addEventListener("canplay", onReady, { once: true });
        incomingVideo.load();
      }
    },
    [hasMultipleVideos]
  );

  const handleTimeUpdate = useCallback(
    (slot: 0 | 1, event: React.SyntheticEvent<HTMLVideoElement>) => {
      if (!hasMultipleVideos || activeSlotRef.current !== slot || transitioningRef.current) {
        return;
      }
      const video = event.currentTarget;
      if (
        Number.isFinite(video.duration) &&
        video.duration > 2 &&
        video.duration - video.currentTime <= CROSSFADE_LEAD_SECONDS
      ) {
        triggerNextCrossfade(slot);
      }
    },
    [hasMultipleVideos, triggerNextCrossfade]
  );

  const handleEnded = useCallback(
    (slot: 0 | 1) => {
      if (!hasMultipleVideos) {
        return;
      }
      triggerNextCrossfade(slot);
    },
    [hasMultipleVideos, triggerNextCrossfade]
  );

  const handleScrollToPrograms = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const target = document.getElementById("programs");
    if (target) {
      target.scrollIntoView({
        behavior: shouldReduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Scholarlink Online Tutors hero"
      style={
        {
          "--safe-top": "max(0.625rem, env(safe-area-inset-top))",
          "--safe-bottom": "env(safe-area-inset-bottom)",
        } as CSSProperties
      }
      className="relative flex h-[100svh] min-h-[560px] w-full flex-col justify-between overflow-hidden bg-[#03152a] dark:bg-[#0b0a08]"
    >
      {/* Full-bleed dual-buffer hero video reel with instant WebP poster & cinema crossfades */}
      <div className="absolute inset-0 overflow-hidden">
        <Image
          src={initialPoster}
          alt="Students learning online during a personalized tutoring session"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[75%_25%] sm:object-center"
        />

        {!shouldReduceMotion
          ? ([0, 1] as const).map((slot) => {
              const src = slotSources[slot];
              if (!src) {
                return null;
              }
              const isActive = activeSlot === slot;
              const isOutgoing = outgoingSlot === slot;
              const layerClass = !firstReady
                ? "z-[1] opacity-0"
                : isActive
                ? "z-[2] opacity-100 transition-opacity duration-[850ms] ease-in-out"
                : isOutgoing
                ? "z-[1] opacity-100"
                : "z-[1] opacity-0";

              return (
                <video
                  key={slot}
                  ref={(node) => {
                    videoRefs.current[slot] = node;
                  }}
                  src={src}
                  autoPlay={slot === 0}
                  loop={!hasMultipleVideos}
                  muted
                  playsInline
                  preload="auto"
                  poster={slot === 0 ? initialPoster : undefined}
                  onCanPlay={() => {
                    if (slot === 0) {
                      setFirstReady(true);
                    } else if (
                      activeSlotRef.current === 0 &&
                      videoRefs.current[0]?.ended &&
                      !transitioningRef.current
                    ) {
                      triggerNextCrossfade(0);
                    }
                  }}
                  onTimeUpdate={(event) => handleTimeUpdate(slot, event)}
                  onEnded={() => handleEnded(slot)}
                  aria-hidden="true"
                  className={`absolute inset-0 h-full w-full object-cover object-[75%_25%] sm:object-center ${layerClass}`}
                />
              );
            })
          : null}

        <div className="hero-gradient absolute inset-0 z-[3]" />
      </div>

      {/* Main Content — vertically centered inside safe visible viewport on every device */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 pb-2 pt-[calc(4rem+var(--safe-top))] sm:px-6 sm:pb-4 sm:pt-24 lg:px-8 lg:pb-4 lg:pt-24">
        <div className="max-w-2xl">
          {/* Editorial 3-line display headline */}
          <m.h1
            className="font-display text-[1.62rem] font-extrabold leading-[1.08] tracking-tight text-white min-[390px]:text-[1.82rem] sm:text-5xl lg:text-[3.6rem]"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <span className="whitespace-nowrap">
              1-on-1 <span className="text-sky-300 dark:text-amber-200">Online Tutoring</span>
            </span>{" "}
            <br />
            &amp; Specialized Courses{" "}
            <br />
            <span className="text-accent">Built for Excellence.</span>
          </m.h1>

          {/* Calm editorial lead copy (zero hyphens or dashes) */}
          <m.p
            className="mt-3 max-w-xl text-sm font-normal leading-relaxed text-slate-200/95 dark:text-stone-200/95 sm:mt-5 sm:text-base"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
          >
            Live individual academic tutoring for IGCSE, O/A Levels, IB, and school
            subjects alongside structured online courses in Tech, Languages,
            Quran, and Creative Media. Trusted by families across the GCC, UK,
            Canada, and worldwide.
          </m.p>

          {/* Grounded crisp CTAs */}
          <m.div
            className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-3"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.14 }}
          >
            <Link
              href="/request-tutor"
              className="group inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#f6be24] to-accent px-4 py-2.5 text-xs font-extrabold tracking-tight text-primary shadow-[0_10px_28px_-10px_rgba(234,170,0,0.7)] ring-1 ring-inset ring-white/40 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#fccb3c] hover:to-[#efb410] hover:shadow-[0_14px_32px_-10px_rgba(234,170,0,0.85)] active:translate-y-0 sm:min-h-[48px] sm:gap-2 sm:px-7 sm:py-3 sm:text-sm"
            >
              <span className="whitespace-nowrap">Book Free Demo</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 sm:h-4 sm:w-4" />
            </Link>
            <a
              href="#programs"
              onClick={handleScrollToPrograms}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/20 sm:min-h-[48px] sm:gap-2 sm:px-7 sm:py-3 sm:text-sm"
            >
              <span className="whitespace-nowrap">Explore Programs</span>
              <ArrowDown className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            </a>
          </m.div>

          {/* Single-row hairline-divided institutional metrics strip across all devices */}
          <m.dl
            className="mt-5 grid max-w-xl grid-cols-4 divide-x divide-white/15 border-t border-white/15 pt-4 sm:mt-9 sm:pt-6"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            {HERO_METRICS.map((metric, idx) => (
              <div
                key={metric.label}
                className={idx === 0 ? "pr-2 sm:pr-5" : "px-2 sm:px-5"}
              >
                <dt className="font-display text-base font-extrabold tabular-nums tracking-tight text-white min-[390px]:text-lg sm:text-[1.65rem]">
                  <AnimatedMetricValue
                    numeric={metric.numeric}
                    suffix={metric.suffix}
                    fallback={metric.value}
                    reducedMotion={Boolean(shouldReduceMotion)}
                  />
                </dt>
                <dd className="mt-0.5 truncate text-[10px] font-medium text-slate-300/90 dark:text-stone-300/90 sm:mt-1 sm:text-xs">
                  <span className="sm:hidden">{metric.shortLabel}</span>
                  <span className="hidden sm:inline">{metric.label}</span>
                </dd>
              </div>
            ))}
          </m.dl>
        </div>
      </div>

      {/* Bottom Scroll Cue — tight 24px margin inside 100svh so white content begins immediately on scroll */}
      <div className="relative z-10 flex justify-center pb-[calc(1.5rem+var(--safe-bottom))] sm:pb-6">
        <a
          href="#programs"
          onClick={handleScrollToPrograms}
          className="group inline-flex flex-col items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-300/85 transition hover:text-white sm:gap-2"
        >
          <span className="flex h-6 w-4 items-start justify-center rounded-full border border-white/35 p-1 sm:h-7">
            <span className="h-1.5 w-1 rounded-full bg-accent transition-transform duration-300 group-hover:translate-y-1.5" />
          </span>
          <span>Scroll to explore</span>
        </a>
      </div>
    </section>
  );
}
