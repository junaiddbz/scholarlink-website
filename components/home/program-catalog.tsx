"use client";

import Link from "next/link";
import { useMemo } from "react";
import { m, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Download,
  GraduationCap,
  LayoutGrid,
} from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { useCatalogData } from "@/hooks/use-catalog-data";
import {
  inferCategoryProgramType,
  inferProgramType,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import { getProgramHref } from "@/lib/program-seo";
import { getCourseCategoryHubHref } from "@/lib/seo-hubs";
import {
  getCategoryIcon,
  getCategoryTheme,
  getProgramIcon,
} from "@/lib/program-themes";

interface ProgramCatalogProps {
  initialCategories?: ProgramCategoryMeta[];
  initialPrograms?: Program[];
}

export function ProgramCatalog({
  initialCategories,
  initialPrograms,
}: ProgramCatalogProps = {}) {
  const shouldReduceMotion = useReducedMotion();
  const { categories, programs } = useCatalogData({
    categories: initialCategories,
    programs: initialPrograms,
  });

  const categoryMap = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat])),
    [categories]
  );

  const academicPrograms = useMemo(
    () =>
      programs.filter(
        (program) =>
          inferProgramType(program, categoryMap.get(program.category)) === "tutoring"
      ),
    [categoryMap, programs]
  );

  const courseCategories = useMemo(() => {
    const hasCustomOrder = categories.some(
      (category) => typeof category.sortOrder === "number"
    );

    const enriched = categories
      .map((category, originalIndex) => {
        const courseItems = programs.filter(
          (program) =>
            program.category === category.id &&
            inferProgramType(program, category) === "course"
        );
        return {
          ...category,
          count: courseItems.length,
          originalIndex,
        };
      })
      .filter(
        (cat) => cat.count > 0 || inferCategoryProgramType(cat) === "course"
      );

    if (hasCustomOrder) {
      return enriched;
    }

    return enriched.sort(
      (a, b) => b.count - a.count || a.originalIndex - b.originalIndex
    );
  }, [categories, programs]);

  const totalCourseCount = useMemo(
    () =>
      programs.filter(
        (program) =>
          inferProgramType(program, categoryMap.get(program.category)) === "course"
      ).length,
    [categoryMap, programs]
  );

  return (
    <section
      id="programs"
      className="scroll-mt-20 bg-transparent py-8 sm:py-11 lg:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <m.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-5 flex flex-col gap-3 sm:mb-6 lg:mb-7 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
              What We Offer
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-3xl lg:text-4xl">
              Academic Tutoring &amp; Specialized Courses
            </h2>
          </div>

          <a
            href="/assets/docs/prospectus.pdf"
            download
            className="inline-flex w-fit items-center justify-center gap-1.5 rounded-full border border-slate-300/90 bg-white/95 px-4 py-2 text-xs font-bold text-primary shadow-sm transition-colors hover:border-primary/40 hover:bg-white dark:border-amber-100/15 dark:bg-[#161410]/90 dark:text-stone-200 dark:shadow-none dark:hover:border-amber-300/60 dark:hover:text-accent md:px-5 md:py-2.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Prospectus (PDF)</span>
          </a>
        </m.div>

        {/* Symmetrical Twin Cards — Fuller Desktop Presence & Tighter Rhythm */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
          {/* CARD 1: Academic Tutoring */}
          <m.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="h-full"
          >
            <SpotlightCard className="h-full rounded-3xl border border-primary/20 bg-white/95 shadow-[0_14px_34px_-22px_rgba(0,40,85,0.22)] ring-1 ring-primary/[0.06] transition-colors hover:border-primary/40 dark:border-amber-100/15 dark:bg-[#161410]/85 dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.08)] dark:ring-0 dark:hover:border-amber-300/45">
              {/* Restrained Internal Aurora Wave (Pure feathered radial gradients — zero GPU blur pass) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
              >
                <div className="card-aurora-wave-a absolute -left-24 -top-24 h-80 w-96 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.10)_0%,rgba(56,189,248,0.045)_34%,rgba(147,197,253,0.015)_56%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(255,224,148,0.055)_0%,rgba(234,178,64,0.022)_36%,transparent_72%)]" />
                <div className="card-aurora-wave-b absolute -bottom-24 -right-20 h-72 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(14,165,233,0.08)_0%,rgba(234,170,0,0.035)_38%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(246,198,92,0.045)_0%,rgba(218,154,48,0.018)_38%,transparent_72%)]" />
                {/* Sleek sweeping top rim light */}
                <div className="absolute inset-x-0 top-0 h-[1.5px] overflow-hidden">
                  <div className="card-rim-shimmer h-full w-2/5 bg-gradient-to-r from-transparent via-sky-500/65 to-transparent dark:via-amber-200/70" />
                </div>
              </div>

              <article className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6 lg:p-7">
                <div className="flex flex-1 flex-col">
                  {/* Consistent Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/[0.08] text-primary ring-1 ring-primary/10 dark:bg-amber-300/10 dark:text-accent dark:ring-amber-200/20">
                        <GraduationCap className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-2xl">
                          Academic Tutoring
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-stone-400 sm:text-sm">
                          Tailored to your school curriculum and exam board.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Clean Subject Grid — Frosted tiles so the living aurora glides beneath */}
                  <div className="mt-5 grid flex-1 grid-cols-1 gap-2.5 sm:auto-rows-fr sm:grid-cols-2 sm:gap-3">
                    {academicPrograms.slice(0, 6).map((subject, idx) => {
                      const SubjectIcon = getProgramIcon(subject.icon);
                      const subjectHref = getProgramHref(
                        subject,
                        categoryMap.get(subject.category),
                        programs
                      );
                      return (
                        <Link
                          key={subject.id}
                          href={subjectHref}
                          className={`group items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/85 px-3.5 py-3 transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-white hover:shadow-sm dark:border-amber-100/10 dark:bg-[#1f1c16]/85 dark:hover:border-amber-300/45 dark:hover:bg-[#27231b] sm:px-4 sm:py-4 ${
                            idx >= 4 ? "hidden sm:flex" : "flex"
                          }`}
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm ring-1 ring-slate-200/80 transition group-hover:bg-primary group-hover:text-white dark:bg-amber-200/10 dark:text-accent dark:shadow-none dark:ring-amber-200/15 dark:group-hover:bg-accent dark:group-hover:text-primary sm:h-10 sm:w-10">
                            <SubjectIcon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-extrabold text-primary dark:text-[#f7f4ee] sm:text-sm">
                              {subject.title}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-stone-400 sm:text-xs">
                              {subject.subcategory || "All Boards"}
                            </p>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary dark:text-stone-500 dark:group-hover:text-accent" />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Consistent Footer Bar */}
                <div className="mt-5 flex flex-col gap-3 border-t border-slate-200/85 pt-4 dark:border-amber-100/10 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-stone-400">
                    IGCSE · O/A Levels · IB · Grades 1–12
                  </p>
                  <Link
                    href="/academic-tutoring"
                    className="group inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-5 py-2 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light sm:w-auto"
                  >
                    <span>Explore All Tutoring</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            </SpotlightCard>
          </m.div>

          {/* CARD 2: Specialized Courses */}
          <m.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="h-full"
          >
            <SpotlightCard className="h-full rounded-3xl border border-primary/20 bg-white/95 shadow-[0_14px_34px_-22px_rgba(0,40,85,0.22)] ring-1 ring-primary/[0.06] transition-colors hover:border-primary/40 dark:border-amber-100/15 dark:bg-[#161410]/85 dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.08)] dark:ring-0 dark:hover:border-amber-300/45">
              {/* Restrained Internal Aurora Wave (Pure feathered radial gradients — zero GPU blur pass) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
              >
                <div className="card-aurora-wave-b absolute -right-24 -top-24 h-80 w-96 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(234,170,0,0.095)_0%,rgba(251,191,36,0.04)_36%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(246,198,92,0.055)_0%,rgba(255,224,148,0.022)_36%,transparent_72%)]" />
                <div className="card-aurora-wave-a absolute -bottom-24 -left-20 h-72 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.075)_0%,rgba(59,130,246,0.035)_38%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(255,234,180,0.045)_0%,rgba(218,154,48,0.018)_38%,transparent_72%)]" />
                {/* Sleek sweeping top rim light (staggered) */}
                <div className="absolute inset-x-0 top-0 h-[1.5px] overflow-hidden">
                  <div className="card-rim-shimmer-delayed h-full w-2/5 bg-gradient-to-r from-transparent via-accent/70 to-transparent dark:via-accent/75" />
                </div>
              </div>

              <article className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6 lg:p-7">
                <div className="flex flex-1 flex-col">
                  {/* Consistent Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/[0.08] text-primary ring-1 ring-primary/10 dark:bg-amber-300/10 dark:text-accent dark:ring-amber-200/20">
                        <LayoutGrid className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-2xl">
                          Specialized Courses
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-stone-400 sm:text-sm">
                          Structured skill tracks with clear syllabus PDFs.
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-1 text-[11px] font-bold text-primary dark:border-amber-100/15 dark:bg-[#1f1c16]/90 dark:text-stone-200">
                      {totalCourseCount} Courses
                    </span>
                  </div>

                  {/* Matching 2-Column Category Grid — Frosted tiles so the living aurora glides beneath */}
                  <div className="mt-5 grid flex-1 grid-cols-1 gap-2.5 sm:auto-rows-fr sm:grid-cols-2 sm:gap-3">
                    {courseCategories.map((category) => {
                      const Icon = getCategoryIcon(category);
                      const theme = getCategoryTheme(category);
                      const categoryHref =
                        getCourseCategoryHubHref(category.id) ??
                        `/courses?category=${encodeURIComponent(category.id)}`;

                      return (
                        <Link
                          key={category.id}
                          href={categoryHref}
                          className="group flex h-full items-start gap-3 rounded-2xl border border-slate-200/90 bg-white/85 p-3.5 transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-white hover:shadow-sm dark:border-amber-100/10 dark:bg-[#1f1c16]/85 dark:hover:border-amber-300/45 dark:hover:bg-[#27231b] sm:flex-col sm:justify-between sm:p-4 lg:p-5"
                        >
                          <div className="flex shrink-0 items-center justify-between sm:w-full">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${theme.iconTileClassName}`}
                            >
                              <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                            </span>
                            <span className="hidden rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200/80 dark:bg-amber-100/10 dark:text-stone-300 dark:ring-amber-100/15 sm:inline-flex">
                              {category.count}{" "}
                              {category.count === 1 ? "course" : "courses"}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1 sm:mt-3 sm:w-full">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="truncate text-xs font-extrabold text-primary transition-colors group-hover:text-primary-light dark:text-[#f7f4ee] dark:group-hover:text-accent sm:text-sm">
                                {category.title}
                              </h4>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary dark:text-stone-500 dark:group-hover:text-accent" />
                            </div>
                            <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-stone-400 sm:hidden">
                              {category.count}{" "}
                              {category.count === 1 ? "course" : "courses"}
                            </p>
                            <p className="mt-1 line-clamp-1 text-[11px] leading-relaxed text-slate-600 dark:text-stone-400 sm:mt-1.5 sm:line-clamp-2 sm:text-xs">
                              {category.description}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Clean Footer Bar */}
                <div className="mt-5 flex items-center justify-end border-t border-slate-200/85 pt-4 dark:border-amber-100/10 sm:mt-6">
                  <Link
                    href="/courses"
                    className="group inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-5 py-2 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light sm:w-auto"
                  >
                    <span>Explore All Courses</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            </SpotlightCard>
          </m.div>
        </div>
      </div>
    </section>
  );
}
