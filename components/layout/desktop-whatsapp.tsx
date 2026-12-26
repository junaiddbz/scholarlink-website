"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { isPortalPath } from "@/lib/portal-routes";

export function DesktopWhatsApp() {
  const pathname = usePathname();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFooterVisible, setIsFooterVisible] = useState(false);

  useEffect(() => {
    const onModalState = (event: Event) => {
      const customEvent = event as CustomEvent<{ open?: boolean }>;
      setIsModalOpen(Boolean(customEvent.detail?.open));
    };

    setIsModalOpen(document.body.classList.contains("course-modal-open"));
    window.addEventListener("course-modal-state", onModalState as EventListener);
    return () =>
      window.removeEventListener("course-modal-state", onModalState as EventListener);
  }, []);

  useEffect(() => {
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

  if (isPortalPath(pathname) || isModalOpen) {
    return null;
  }

  const text = encodeURIComponent(
    "Hello Scholarlink, I would like to request a tutor and schedule a free demo class."
  );

  return (
    <a
      href={`https://wa.me/923310207775?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Scholarlink on WhatsApp"
      aria-hidden={isFooterVisible}
      tabIndex={isFooterVisible ? -1 : 0}
      className={`fixed bottom-6 right-6 z-30 hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-[#0b7a4b] px-4 py-2.5 text-xs font-bold text-white shadow-[0_12px_28px_-10px_rgba(6,95,70,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#096940] lg:inline-flex ${
        isFooterVisible
          ? "pointer-events-none translate-y-4 opacity-0"
          : "translate-y-0 opacity-100"
      }`}
    >
      <MessageCircle className="h-4 w-4" />
      <span>WhatsApp Us</span>
    </a>
  );
}
