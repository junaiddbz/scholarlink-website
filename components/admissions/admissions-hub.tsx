"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  ClipboardCheck,
  Users,
} from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";

const processSteps = [
  {
    number: "01",
    title: "Submit Request",
    detail: "Share grade, subjects, and timezone in under a minute.",
  },
  {
    number: "02",
    title: "Tutor Matching",
    detail: "We pair a vetted specialist for your exact board.",
  },
  {
    number: "03",
    title: "Free Demo Class",
    detail: "Try a live session with zero obligation before enrolling.",
  },
  {
    number: "04",
    title: "Start Weekly",
    detail: "Begin flexible classes with clear parent updates.",
  },
];

const includedPillars = [
  {
    icon: Users,
    title: "1-on-1 & Small Group Options",
    description: "Individual mentorship or focused small batches matched to student pace.",
  },
  {
    icon: CalendarClock,
    title: "Global Timezone Flexibility",
    description: "Evening and weekend slots across GCC, UK, Canada, US, and Pakistan.",
  },
  {
    icon: BookOpenCheck,
    title: "International Curricula",
    description: "Cambridge O/A Levels, IGCSE, IB, GCSE, American, and Federal Board.",
  },
  {
    icon: ClipboardCheck,
    title: "Parent Progress Updates",
    description: "Regular feedback, homework checkpoints, and timed past-paper reviews.",
  },
];

export function AdmissionsHub() {
  return (
    <>
      <PageBanner
        breadcrumbLabel="Admissions"
        eyebrow="Start Anytime"
        title={
          <>
            Simple Onboarding,
            <br />
            Free Trial Before You Enroll
          </>
        }
        description="Start any day of the year with a complimentary live demo class before committing."
      >
        <Link
          href="/request-tutor"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-xs font-extrabold text-primary transition hover:bg-accent-light sm:text-sm"
        >
          <span>Request a Tutor</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </PageBanner>

      {/* 4-Step Overview Band */}
      <section className="border-b border-slate-200/80 bg-[#e9eff6] py-8 dark:border-amber-100/10 dark:bg-[#0b0a08] sm:py-14 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 max-w-2xl sm:mb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
              How It Works
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-3xl">
              From First Inquiry To Live Classes
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {processSteps.map((item) => (
              <article
                key={item.number}
                className="flex h-full flex-col rounded-2xl border border-slate-300/85 bg-white p-4 shadow-[0_8px_24px_-16px_rgba(0,40,85,0.16)] dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.06)] md:p-6"
              >
                <p className="font-display text-xs font-extrabold tracking-widest text-accent-dark dark:text-accent md:text-sm">
                  {item.number}
                </p>
                <h3 className="mt-1.5 text-sm font-extrabold text-primary dark:text-[#f7f4ee] md:mt-2.5 md:text-lg">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-stone-300 md:mt-2 md:text-sm">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* What's Included Band */}
      <section className="bg-white py-8 dark:bg-[#110f0c] sm:py-14 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 max-w-2xl sm:mb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
              What Every Family Gets
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-3xl">
              Built Around Real Student Progress
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5">
            {includedPillars.map((pillar) => (
              <article
                key={pillar.title}
                className="flex items-start gap-3.5 rounded-2xl border border-slate-300/85 bg-[#f8fafc] p-4 dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.06)] md:block md:p-6"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-primary ring-1 ring-slate-300/80 dark:bg-amber-200/10 dark:text-accent dark:ring-amber-200/15 md:mb-4 md:h-11 md:w-11 md:rounded-xl">
                  <pillar.icon className="h-4 w-4 md:h-5 md:w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-primary dark:text-[#f7f4ee] md:text-lg">
                    {pillar.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-stone-300 md:mt-1.5 md:text-sm">
                    {pillar.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Direct Conversion Band */}
      <section className="border-t border-white/10 bg-[#001d3d] py-8 text-white dark:border-amber-100/10 dark:bg-[#0e0c09] sm:py-12 md:py-14">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
              Ready To Start?
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-white sm:text-3xl">
              Book Your Free Demo Class Today
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Takes under a minute with zero upfront payment.
            </p>
          </div>

          <Link
            href="/request-tutor"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-xs font-extrabold text-primary transition hover:bg-accent-light sm:text-sm"
          >
            <span>Request a Tutor</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
