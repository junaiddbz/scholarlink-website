"use client";

import { useEffect, useState } from "react";
import { m } from "framer-motion";
import { MessageCircle, ArrowRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isPortalPath } from "@/lib/portal-routes";

export function MobileBar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [category, setCategory] = useState("academic");
  const [isRevealed, setIsRevealed] = useState(false);
  const [isFooterVisible, setIsFooterVisible] = useState(false);
  const [isAtOrPastAdmissions, setIsAtOrPastAdmissions] = useState(false);
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (pathname === "/academic-tutoring") {
      setCategory("academic");
      return;
    }
    if (pathname !== "/courses") {
      setCategory("");
      return;
    }

    const params = new URLSearchParams(window.location.search);
    setCategory(params.get("category") || "");
  }, [pathname]);

  useEffect(() => {
    // MobileBar is lg:hidden — skip all scroll & observer work on desktop viewports
    if (typeof window === "undefined") return;
    const desktopMql = window.matchMedia("(min-width: 1024px)");
    if (desktopMql.matches) {
      setIsRevealed(false);
      setIsAtOrPastAdmissions(false);
      return;
    }

    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const nextRevealed = window.scrollY > 260;
      setIsRevealed((prev) => (prev === nextRevealed ? prev : nextRevealed));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Observe admissions section without forcing layout reads on every scroll tick
    const admissionsSection = document.getElementById("admissions");
    let admissionsObserver: IntersectionObserver | null = null;
    if (admissionsSection && typeof IntersectionObserver !== "undefined") {
      admissionsObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          const pastOrVisible =
            entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight;
          setIsAtOrPastAdmissions(pastOrVisible);
        },
        { threshold: 0 }
      );
      admissionsObserver.observe(admissionsSection);
    } else {
      setIsAtOrPastAdmissions(false);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      admissionsObserver?.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(min-width: 1024px)").matches) {
      return;
    }
    const footer = document.querySelector("footer[role='contentinfo']");
    if (!footer || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setIsFooterVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.08 }
    );

    observer.observe(footer);
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    const onResize = () => {
      setIsCompact(window.innerWidth < 380 || window.innerHeight < 700);
    };

    onResize();
    window.addEventListener("resize", onResize);

    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const onCourseModalState = (event: Event) => {
      const customEvent = event as CustomEvent<{ open?: boolean }>;
      setIsCourseModalOpen(Boolean(customEvent.detail?.open));
    };

    setIsCourseModalOpen(document.body.classList.contains("course-modal-open"));
    window.addEventListener("course-modal-state", onCourseModalState as EventListener);

    return () => window.removeEventListener("course-modal-state", onCourseModalState as EventListener);
  }, []);

  if (
    !mounted ||
    pathname === "/admissions" ||
    pathname === "/request-tutor" ||
    pathname === "/leave-review" ||
    pathname === "/become-a-tutor" ||
    pathname === "/privacy" ||
    isPortalPath(pathname)
  ) {
    return null;
  }

  const isAcademicPage = pathname === "/academic-tutoring";
  const isCoursesPage = pathname === "/courses";

  const categoryLabel = isAcademicPage
    ? "Academic Tutoring"
    : category === "quran"
      ? "Quran courses"
      : category === "computer"
        ? "Computer courses"
        : category === "language"
          ? "Language courses"
          : category === "media"
            ? "Video & Photo Editing courses"
            : "your courses";

  const whatsappText = encodeURIComponent(
    isAcademicPage || isCoursesPage
      ? `Hello Scholarlink, I am interested in ${categoryLabel}. Please guide me about enrollment and timings.`
      : "Hello Scholarlink, I would like to book a free demo class and get guidance about Academic Tutoring and Courses."
  );

  const shouldShow =
    isRevealed && !isAtOrPastAdmissions && !isFooterVisible && !isCourseModalOpen;

  return (
    <m.div
      suppressHydrationWarning
      className="fixed left-3 right-3 z-40 lg:hidden"
      style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      initial={{ opacity: 0, y: 22 }}
      animate={{
        opacity: shouldShow ? 1 : 0,
        y: shouldShow ? 0 : 22,
        pointerEvents: shouldShow ? "auto" : "none",
      }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="relative overflow-hidden rounded-full border border-primary/15 bg-white/95 p-1.5 shadow-[0_20px_48px_-34px_rgba(3,44,96,0.78)] backdrop-blur-xl dark:border-amber-100/15 dark:bg-[#14120e]/95">
        <div className="relative flex gap-2">
          <m.a
            href={`https://wa.me/923310207775?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-3 py-2.5 text-xs font-bold text-white transition hover:bg-primary-light dark:border dark:border-amber-100/15 dark:bg-[#201d17] dark:hover:bg-[#2a251d] sm:gap-2 sm:text-sm"
            whileTap={{ scale: 0.96 }}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-300/35">
              <MessageCircle className="h-3.5 w-3.5" />
            </span>
            <span className="whitespace-nowrap">{isCompact ? "WhatsApp" : "WhatsApp"}</span>
          </m.a>

          <m.div
            className="flex flex-1 items-center justify-center rounded-full bg-gradient-to-b from-[#f6be24] to-accent text-xs font-extrabold tracking-tight text-primary shadow-[0_8px_20px_-8px_rgba(234,170,0,0.75)] ring-1 ring-inset ring-white/40 transition hover:from-[#fccb3c] hover:to-[#efb410] sm:text-sm"
            whileTap={{ scale: 0.96 }}
          >
            <Link
              href="/request-tutor"
              className="flex h-full w-full items-center justify-center gap-1.5 px-3 py-2.5 sm:gap-2"
            >
              <span className="whitespace-nowrap">
                {isCompact ? "Book Demo" : "Book Free Demo"}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            </Link>
          </m.div>
        </div>
      </div>
    </m.div>
  );
}
