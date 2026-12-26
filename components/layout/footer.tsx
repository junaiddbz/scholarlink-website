"use client";

import {
  Download,
  GraduationCap,
  Instagram,
  KeyRound,
  Mail,
  MessageCircle,
  ShieldCheck,
  Youtube,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PORTAL_ROUTES } from "@/lib/portal-routes";

const FOOTER_LINKS = [
  { href: "/academic-tutoring", label: "Tutoring" },
  { href: "/courses", label: "Courses" },
  { href: "/tutors", label: "Tutors" },
  { href: "/reviews", label: "Reviews" },
  { href: "/admissions", label: "Admissions" },
  { href: "/about", label: "About" },
];

const CONTACT_AND_SOCIAL_PILLS = [
  {
    href: "https://wa.me/923310207775",
    label: "WhatsApp",
    icon: MessageCircle,
    external: true,
    className:
      "text-emerald-400 hover:border-emerald-400/60 hover:bg-emerald-500/15 hover:text-emerald-300",
  },
  {
    href: "mailto:scholarlinkonlinetutors@gmail.com",
    label: "Email",
    icon: Mail,
    external: false,
    className:
      "text-accent hover:border-accent/60 hover:bg-accent/15 hover:text-accent-light",
  },
  {
    href: "https://www.instagram.com/scholarlink_online_tutors_",
    label: "Instagram",
    icon: Instagram,
    external: true,
    className:
      "text-pink-400 hover:border-pink-400/60 hover:bg-pink-500/15 hover:text-pink-300",
  },
  {
    href: "https://www.youtube.com/@scholarlinkonlinetutors",
    label: "YouTube",
    icon: Youtube,
    external: true,
    className:
      "text-red-400 hover:border-red-400/60 hover:bg-red-500/15 hover:text-red-300",
  },
];

function ContactSocialGroup({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 sm:gap-2 ${className}`.trim()}>
      {CONTACT_AND_SOCIAL_PILLS.map((item) => {
        const Icon = item.icon;
        return (
          <a
            key={item.label}
            href={item.href}
            target={item.external ? "_blank" : undefined}
            rel={item.external ? "noopener noreferrer" : undefined}
            aria-label={item.label}
            title={item.label}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 transition sm:h-9 sm:w-9 ${item.className}`}
          >
            <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </a>
        );
      })}
    </div>
  );
}

export function Footer() {
  return (
    <footer
      className="relative overflow-hidden border-t border-white/10 bg-[#021224] text-slate-300 dark:border-amber-100/10 dark:bg-[#080706] dark:text-stone-300"
      role="contentinfo"
    >
      {/* Subtle golden top hairline accent */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/45 to-transparent"
        aria-hidden="true"
      />
      {/* Faint ambient institutional glow (Light: navy+gold / Dark: pure warm champagne) */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_0%,rgba(234,170,0,0.06),transparent_48%),radial-gradient(ellipse_at_10%_100%,rgba(56,189,248,0.05),transparent_45%)] dark:bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,224,148,0.04),transparent_52%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
        {/* Main Editorial Row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center lg:gap-8">
          {/* Brand Signature */}
          <div className="lg:col-span-4">
            <div className="flex items-center justify-between gap-3">
              <Link href="/" className="group inline-flex items-center gap-2.5 sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center transition-transform group-hover:scale-105 sm:h-10 sm:w-10">
                  <Image
                    src="/assets/brand/logo-dark.png"
                    alt="Scholarlink Online Tutors Logo"
                    width={40}
                    height={40}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="leading-none">
                  <p className="font-display text-sm font-extrabold tracking-tight text-white sm:text-[15px]">
                    SCHOLARLINK
                  </p>
                  <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:text-[10px]">
                    Online Tutors
                  </span>
                </div>
              </Link>

              {/* Mobile Unified Contact + Social Icon Pills */}
              <ContactSocialGroup className="lg:hidden" />
            </div>

            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-400">
              Personal individual and small group online mentorship across the GCC, UK, Canada, and worldwide.
            </p>
          </div>

          {/* Clean Navigation Links — symmetrical 2x3 grid on mobile, single row on sm+/lg+ */}
          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-3 gap-x-4 gap-y-2.5 text-xs font-medium text-slate-300 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5 lg:col-span-5 lg:flex-nowrap lg:justify-center lg:gap-x-6"
          >
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap transition-colors hover:text-accent"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Desktop Unified Contact + Social Icon Pills */}
          <div className="hidden lg:col-span-3 lg:flex lg:justify-end">
            <ContactSocialGroup />
          </div>
        </div>

        {/* Bottom Hairline Legal & Utility Bar */}
        <div className="mt-6 flex flex-col items-start justify-between gap-2.5 border-t border-white/10 pt-4 text-[11px] text-slate-500 dark:border-amber-100/10 dark:text-stone-500 sm:flex-row sm:items-center lg:mt-8 lg:pt-5">
          <p className="text-slate-400 dark:text-stone-400">
            © {new Date().getFullYear()} Scholarlink Online Tutors. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <Link
              href="/become-a-tutor"
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-slate-400 transition hover:text-accent"
            >
              <GraduationCap className="h-3 w-3 text-accent/80" />
              <span>Become a Tutor</span>
            </Link>
            <Link
              href="/privacy"
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-slate-400 transition hover:text-accent"
            >
              <ShieldCheck className="h-3 w-3 text-accent/80" />
              <span>Privacy</span>
            </Link>
            <a
              href="/assets/docs/prospectus.pdf"
              download
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-slate-400 transition hover:text-accent"
            >
              <Download className="h-3 w-3 text-accent/80" />
              <span>Prospectus (PDF)</span>
            </a>
            <Link
              href={PORTAL_ROUTES.hub}
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-slate-400 transition hover:text-accent"
            >
              <KeyRound className="h-3 w-3 text-accent/80" />
              <span>Portal</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
