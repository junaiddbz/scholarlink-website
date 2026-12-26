"use client";

import { useRef } from "react";
import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, CheckCircle, FileEdit, SearchCheck, Users } from "lucide-react";
import Link from "next/link";
import { SpotlightCard } from "@/components/ui/spotlight-card";

const steps = [
  {
    icon: FileEdit,
    number: "01",
    title: "Submit Request",
    detail: "Share grade, subjects, and preferred timezone in under a minute.",
    shortDetail: "Share grade, subjects, and timezone.",
  },
  {
    icon: SearchCheck,
    number: "02",
    title: "Tutor Match",
    detail: "Our heads review goals, curriculum board, and match the ideal mentor.",
    shortDetail: "We pair a vetted subject specialist.",
  },
  {
    icon: Users,
    number: "03",
    title: "Free Demo Class",
    detail: "Attend a live trial class with zero obligation before enrolling.",
    shortDetail: "Try a live session with no obligation.",
  },
  {
    icon: CheckCircle,
    number: "04",
    title: "Start Anytime",
    detail: "Begin weekly classes with clear progress tracking for parents.",
    shortDetail: "Weekly classes with parent updates.",
  },
];

export function Admissions() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 85%", "center 45%"],
  });

  const lineScaleX = useTransform(scrollYProgress, [0, 1], [0.06, 1]);

  return (
    <section
      ref={sectionRef}
      id="admissions"
      className="relative scroll-mt-20 overflow-hidden border-t border-white/10 bg-[#001d3d] py-10 text-white dark:border-amber-100/10 dark:bg-[#0f0d0a] sm:py-14 lg:py-20"
    >
      {/* Living Centered Aurora inside the Band (Pure feathered radial gradients — zero GPU blur pass) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="living-center-breathe absolute left-1/2 top-1/2 h-[28rem] w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.11)_0%,rgba(56,189,248,0.04)_38%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(255,224,148,0.055)_0%,rgba(234,178,64,0.022)_38%,transparent_72%)]" />
        <div className="living-wave-a absolute left-1/2 top-1/2 h-[24rem] w-[92%] -translate-x-1/2 -translate-y-1/2 rotate-6 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(79,70,229,0.12)_0%,rgba(79,70,229,0.04)_40%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(246,198,92,0.035)_0%,rgba(218,154,48,0.014)_40%,transparent_72%)]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <m.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 flex flex-col gap-4 sm:mb-10 lg:mb-10 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent sm:text-xs">
              How It Works
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-white dark:text-[#f7f4ee] sm:text-3xl lg:text-4xl">
              From Inquiry To First Class
            </h2>
            <p className="mt-2.5 hidden text-sm leading-relaxed text-slate-300 dark:text-stone-300 md:block md:text-base">
              Guided parent onboarding with a complimentary demo session before you commit.
            </p>
          </div>

          <div>
            <Link
              href="/request-tutor"
              className="group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f6be24] to-accent px-6 py-2.5 text-xs font-extrabold tracking-tight text-primary shadow-[0_10px_28px_-10px_rgba(234,170,0,0.65)] ring-1 ring-inset ring-white/40 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#fccb3c] hover:to-[#efb410] hover:shadow-[0_14px_32px_-10px_rgba(234,170,0,0.85)] sm:text-sm"
            >
              <span>Book Free Demo</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 sm:h-4 sm:w-4" />
            </Link>
          </div>
        </m.div>

        {/* Scroll-Drawing Golden Progress Connector */}
        <div className="relative mb-4 sm:mb-6" aria-hidden="true">
          <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-white/10">
            <m.div
              style={{
                scaleX: shouldReduceMotion ? 1 : lineScaleX,
                transformOrigin: "left",
              }}
              className="h-full w-full bg-gradient-to-r from-sky-400 via-accent to-amber-300 shadow-[0_0_12px_rgba(234,170,0,0.85)] dark:from-amber-200 dark:via-accent dark:to-amber-400"
            />
          </div>

          {/* 4 Step Milestone Nodes aligned cleanly above the desktop 4-column grid */}
          <div className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 grid-cols-4 gap-5 lg:grid">
            {steps.map((step) => (
              <div key={`node-${step.number}`} className="flex items-center pl-6">
                <span className="h-2.5 w-2.5 rounded-full border border-accent/80 bg-[#001d3d] shadow-[0_0_10px_rgba(234,170,0,0.7)] dark:bg-[#0f0d0a]" />
              </div>
            ))}
          </div>
        </div>

        {/* Mobile: compact 2x2 step strip; Desktop (lg+): full 4-column spotlight cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          {steps.map((step, idx) => (
            <m.div
              key={step.number}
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
              <SpotlightCard
                darkBand
                className="h-full rounded-xl border border-white/15 bg-white/[0.06] transition-colors hover:border-accent/50 hover:bg-white/[0.09] dark:border-amber-100/15 dark:bg-[#181611]/90 dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.07)] dark:hover:border-amber-300/50 dark:hover:bg-[#201d17] md:rounded-2xl"
              >
                <article className="flex h-full flex-col p-3.5 md:p-6">
                  <div className="flex items-center justify-between md:mb-5">
                    <div className="hidden h-10 w-10 items-center justify-center rounded-lg bg-accent/15 text-accent ring-1 ring-accent/25 md:flex">
                      <step.icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-xs font-extrabold tracking-wider text-accent md:text-2xl md:text-white/25 dark:md:text-amber-200/25">
                      {step.number}
                    </span>
                  </div>

                  <h3 className="mt-1 text-sm font-bold leading-snug text-white dark:text-[#f7f4ee] md:mt-0 md:text-lg md:font-extrabold">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300 dark:text-stone-300 md:hidden">
                    {step.shortDetail}
                  </p>
                  <p className="mt-2 hidden text-sm leading-relaxed text-slate-300 dark:text-stone-300 md:block">
                    {step.detail}
                  </p>
                </article>
              </SpotlightCard>
            </m.div>
          ))}
        </div>
      </div>
    </section>
  );
}
