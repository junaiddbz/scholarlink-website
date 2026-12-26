"use client";

import { useState, useEffect } from "react";
import { m } from "framer-motion";
import { ArrowRight, KeyRound, Menu, X, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/layout/theme-provider";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { acquireScrollLock } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/academic-tutoring", label: "Tutoring" },
    { href: "/courses", label: "Courses" },
    { href: "/tutors", label: "Tutors" },
    { href: "/reviews", label: "Reviews" },
    { href: "/admissions", label: "Admissions" },
    { href: "/about", label: "About" },
  ];

  useEffect(() => {
    let rafId = 0;

    const onScroll = () => {
      if (rafId) {
        return;
      }

      rafId = window.requestAnimationFrame(() => {
        const y = window.scrollY;
        setIsScrolled((prev) => {
          const next = y > 36;
          return prev === next ? prev : next;
        });
        rafId = 0;
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }
    return acquireScrollLock();
  }, [mobileMenuOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const isLinkActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    const basePath = href.split("?")[0];
    return pathname === basePath;
  };

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-50 px-3 sm:px-6 pointer-events-none"
        style={{ paddingTop: "max(0.625rem, env(safe-area-inset-top))" }}
      >
        <div
          className={cn(
            "pointer-events-auto mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-full border px-3 transition-all duration-300 sm:px-5",
            isScrolled
              ? "border-slate-200/90 bg-white/95 py-1.5 shadow-[0_12px_34px_-12px_rgba(0,24,52,0.22)] backdrop-blur-xl sm:py-2 dark:border-amber-100/15 dark:bg-[#12100d]/90 dark:shadow-[0_14px_36px_-12px_rgba(0,0,0,0.8)]"
              : "border-white/60 bg-white/95 py-2 shadow-[0_14px_40px_-14px_rgba(0,24,52,0.24)] backdrop-blur-xl sm:py-2.5 dark:border-amber-100/15 dark:bg-[#12100d]/90 dark:shadow-[0_16px_40px_-14px_rgba(0,0,0,0.75)]"
          )}
        >
          {/* Brand Lockup */}
          <Link
            href="/"
            className="flex items-center gap-2 group shrink-0 sm:gap-2.5"
            onClick={() => {
              if (pathname === "/") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center sm:h-10 sm:w-10">
              <Image
                src="/assets/brand/logo.png"
                alt="Scholarlink Online Tutors Logo"
                width={40}
                height={40}
                className="h-full w-full object-contain dark:hidden"
                priority
              />
              <Image
                src="/assets/brand/logo-dark.png"
                alt="Scholarlink Online Tutors Logo"
                width={40}
                height={40}
                className="hidden h-full w-full object-contain dark:block"
                priority
              />
            </div>
            <div className="leading-none">
              <p className="font-display text-[13px] font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-[15px]">
                SCHOLARLINK
              </p>
              <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-stone-400 sm:text-[10px]">
                Online Tutors
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-4 lg:flex xl:gap-5"
          >
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative whitespace-nowrap text-xs font-semibold uppercase tracking-[0.09em] transition-colors",
                    active
                      ? "text-primary dark:text-accent"
                      : "text-slate-600 hover:text-primary dark:text-stone-300 dark:hover:text-[#f7f4ee]"
                  )}
                >
                  {link.label}
                  {active ? (
                    <span className="absolute -bottom-1.5 left-0 right-0 h-[2px] rounded-full bg-accent" />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-primary dark:border-amber-100/15 dark:text-stone-300 dark:hover:bg-amber-200/10 dark:hover:text-accent"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              href="/request-tutor"
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
            >
              <span>Request a Tutor</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-primary transition hover:bg-slate-50 dark:border-amber-100/15 dark:text-accent dark:hover:bg-amber-200/10"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <m.div
        className="fixed inset-0 z-40 flex items-start justify-center overscroll-contain bg-slate-950/60 px-4 pt-20 backdrop-blur-md lg:hidden"
        initial={false}
        animate={{
          opacity: mobileMenuOpen ? 1 : 0,
          pointerEvents: mobileMenuOpen ? "auto" : "none",
        }}
        transition={{ duration: 0.22 }}
        onClick={() => setMobileMenuOpen(false)}
      >
        <m.div
          className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-amber-100/15 dark:bg-[#14120e]"
          initial={false}
          animate={{
            opacity: mobileMenuOpen ? 1 : 0,
            y: mobileMenuOpen ? 0 : -12,
          }}
          transition={{ duration: 0.22 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/10">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              Free Demo Available
            </span>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 dark:border-white/15 dark:text-slate-300"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-semibold transition",
                    active
                      ? "bg-primary/10 text-primary dark:bg-accent/15 dark:text-accent"
                      : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"
                  )}
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 opacity-50" />
                </Link>
              );
            })}
          </nav>

          <Link
            href="/request-tutor"
            onClick={() => setMobileMenuOpen(false)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-primary transition hover:bg-accent-light"
          >
            <span>Request a Tutor</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <div className="mt-3 border-t border-slate-100 pt-3 text-center dark:border-white/10">
            <Link
              href="/portal"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-primary dark:text-slate-400 dark:hover:text-accent"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Tutor &amp; Admin Portal</span>
            </Link>
          </div>
        </m.div>
      </m.div>
    </>
  );
}
