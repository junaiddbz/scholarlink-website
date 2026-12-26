"use client";

import { m } from "framer-motion";
import Link from "next/link";
import {
  ArrowRight,
  Globe,
  HeartHandshake,
  Lightbulb,
  ShieldCheck,
  Target,
  Trophy,
} from "lucide-react";
import { PageBanner } from "@/components/layout/page-banner";

const values = [
  {
    title: "Student-First Learning",
    description: "Every roadmap adapts to the student's pace, level, and goals.",
    icon: HeartHandshake,
  },
  {
    title: "Global Standards",
    description: "Aligned with IGCSE, O/A Level, IB, and international curricula.",
    icon: Globe,
  },
  {
    title: "Character + Excellence",
    description: "Strong academic results paired with steady mentorship and values.",
    icon: ShieldCheck,
  },
  {
    title: "Future Skills",
    description: "Practical courses in tech, languages, Quran, and creative media.",
    icon: Lightbulb,
  },
];

const outcomes = [
  {
    title: "Clear Academic Direction",
    detail: "Structured subject plans matched to each learner's exam board.",
    icon: Target,
  },
  {
    title: "Exam Confidence",
    detail: "Regular past-paper drills and clear feedback loops.",
    icon: Trophy,
  },
  {
    title: "Long-Term Growth",
    detail: "Lasting study discipline, communication, and independence.",
    icon: Globe,
  },
];

export function AboutView() {
  return (
    <>
      <PageBanner
        breadcrumbLabel="About Us"
        eyebrow="About Scholarlink"
        title={
          <>
            Empowering Learners Through
            <br />
            Purpose Driven Education
          </>
        }
        description="High quality, values centered online tutoring and courses for students worldwide."
      >
        <Link
          href="/request-tutor"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-xs font-extrabold text-primary transition hover:bg-accent-light"
        >
          <span>Book a Free Demo</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </PageBanner>

      {/* Core Values Band */}
      <section className="bg-[#e9eff6] py-8 dark:bg-[#0b0a08] sm:py-14 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 max-w-2xl sm:mb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
              What Guides Us
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-3xl">
              Our Core Values
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5">
            {values.map((value, index) => (
              <m.article
                key={value.title}
                className="flex items-start gap-3.5 rounded-2xl border border-slate-300/85 bg-white p-4 shadow-[0_8px_24px_-16px_rgba(0,40,85,0.16)] dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.06)] md:block md:p-6"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.28, delay: index * 0.05 }}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f4f7fb] text-primary ring-1 ring-slate-300/80 dark:bg-amber-200/10 dark:text-accent dark:ring-amber-200/15 md:mb-4 md:h-11 md:w-11 md:rounded-xl">
                  <value.icon className="h-4 w-4 md:h-5 md:w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-primary dark:text-[#f7f4ee] md:mb-1.5 md:text-lg">
                    {value.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-stone-300 md:mt-0 md:text-sm">
                    {value.description}
                  </p>
                </div>
              </m.article>
            ))}
          </div>
        </div>
      </section>

      {/* Outcomes Band */}
      <section className="border-t border-slate-200/90 bg-white py-8 dark:border-amber-100/10 dark:bg-[#110f0c] sm:py-14 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 max-w-2xl sm:mb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
              Student Outcomes
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-3xl">
              Why Families Choose Scholarlink
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-5">
            {outcomes.map((item, index) => (
              <m.article
                key={item.title}
                className="flex items-start gap-3.5 rounded-2xl border border-slate-300/85 bg-[#f8fafc] p-4 dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.06)] md:block md:p-6"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.28, delay: index * 0.05 }}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent-dark dark:text-accent md:mb-4 md:h-11 md:w-11 md:rounded-xl">
                  <item.icon className="h-4 w-4 md:h-5 md:w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-primary dark:text-[#f7f4ee] md:mb-1.5 md:text-lg">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-stone-300 md:mt-0 md:text-sm">
                    {item.detail}
                  </p>
                </div>
              </m.article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
