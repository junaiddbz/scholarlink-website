"use client";

import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";

export function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const toggleVisibility = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        setIsVisible(window.scrollY > 500);
      });
    };

    toggleVisibility();
    window.addEventListener("scroll", toggleVisibility, { passive: true });
    return () => {
      window.removeEventListener("scroll", toggleVisibility);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  useEffect(() => {
    const onCourseModalState = (event: Event) => {
      const customEvent = event as CustomEvent<{ open?: boolean }>;
      setIsCourseModalOpen(Boolean(customEvent.detail?.open));
    };

    setIsCourseModalOpen(document.body.classList.contains("course-modal-open"));
    window.addEventListener(
      "course-modal-state",
      onCourseModalState as EventListener
    );

    return () =>
      window.removeEventListener(
        "course-modal-state",
        onCourseModalState as EventListener
      );
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const show = isVisible && !isCourseModalOpen;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      className={`fixed bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] right-6 z-30 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-primary text-accent shadow-lg transition-all duration-200 hover:-translate-y-1 hover:border-accent/50 hover:shadow-xl active:scale-90 dark:border-amber-100/15 dark:bg-[#161410] dark:hover:border-amber-300/60 lg:bottom-[4.75rem] ${
        show
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <ChevronUp className="h-6 w-6" />
    </button>
  );
}
