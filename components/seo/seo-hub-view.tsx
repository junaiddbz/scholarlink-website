import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";
import { ProgramCard } from "@/components/programs/program-card";
import type { Program, ProgramCategoryMeta } from "@/lib/programs";
import { getProgramHref } from "@/lib/program-seo";
import { SEO_HUBS, type SeoHubConfig } from "@/lib/seo-hubs";
import {
  getTutorDegree,
  getTutorHref,
  getTutorImage,
  getTutorName,
  getTutorRole,
  type TutorMember,
} from "@/lib/tutors";

interface SeoHubViewProps {
  hub: SeoHubConfig;
  programs: Program[];
  allPrograms: Program[];
  categories: ProgramCategoryMeta[];
  tutors: TutorMember[];
  allTutors: TutorMember[];
}

export function SeoHubView({
  hub,
  programs,
  allPrograms,
  categories,
  tutors,
  allTutors,
}: SeoHubViewProps) {
  const isTutoring = hub.pillar === "tutoring";
  const parentLabel = isTutoring ? "Academic Tutoring" : "Online Courses";
  const parentHref = isTutoring ? "/academic-tutoring" : "/courses";
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));

  const requestHref = `/request-tutor?source=${encodeURIComponent(
    hub.ctaSource
  )}&programType=${encodeURIComponent(hub.pillar)}`;

  const whatsappHref = `https://wa.me/923310207775?text=${encodeURIComponent(
    `Hello Scholarlink, I would like to inquire about ${hub.title}.`
  )}`;

  const relatedHubConfigs = hub.relatedHubs
    .map((slug) => SEO_HUBS[slug])
    .filter(Boolean);

  return (
    <>
      {/* Editorial Hub Banner */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#001d3d] text-white dark:border-amber-100/10 dark:bg-[#0e0c09]">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_18%,rgba(234,170,0,0.12),transparent_44%),radial-gradient(circle_at_12%_85%,rgba(56,189,248,0.1),transparent_40%)] dark:bg-[radial-gradient(ellipse_at_50%_45%,rgba(255,224,148,0.055),rgba(234,178,64,0.022)_46%,transparent_72%)]"
          aria-hidden="true"
        />

        <div
          style={
            {
              "--safe-top": "max(0.625rem, env(safe-area-inset-top))",
            } as CSSProperties
          }
          className="relative z-10 mx-auto max-w-7xl px-4 pb-8 pt-[calc(5rem+var(--safe-top))] sm:px-6 sm:pb-12 sm:pt-32 lg:px-8 lg:pb-14"
        >
          <nav
            aria-label="Breadcrumb"
            className="mb-4 text-xs font-medium text-slate-300/90 sm:mb-6"
          >
            <ol className="flex flex-wrap items-center gap-y-1">
              <li>
                <Link href="/" className="transition-colors hover:text-accent">
                  Home
                </Link>
              </li>
              <li aria-hidden="true" className="mx-2 text-slate-500">
                /
              </li>
              <li>
                <Link
                  href={parentHref}
                  className="transition-colors hover:text-accent"
                >
                  {parentLabel}
                </Link>
              </li>
              <li aria-hidden="true" className="mx-2 text-slate-500">
                /
              </li>
              <li aria-current="page" className="font-semibold text-white">
                {hub.shortLabel}
              </li>
            </ol>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent sm:text-xs">
                {hub.eyebrow}
              </p>
              <h1 className="mt-2 font-display text-2xl font-extrabold leading-[1.12] tracking-tight text-white dark:text-[#f7f4ee] sm:text-4xl lg:text-[2.8rem]">
                {hub.title}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200/90 dark:text-stone-300 sm:text-base">
                {hub.heroDescription}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
              <Link
                href={requestHref}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-primary shadow-sm transition hover:bg-accent-light sm:px-6 sm:text-sm"
              >
                <span>{hub.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold text-white transition hover:border-white/40 hover:bg-white/15 sm:text-sm"
              >
                <MessageCircle className="h-4 w-4 text-emerald-300" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Quotable At-a-Glance Fact Strip */}
          <dl className="mt-6 grid grid-cols-2 gap-2.5 border-t border-white/15 pt-5 sm:mt-8 sm:grid-cols-4 sm:gap-3.5 sm:pt-6">
            {hub.facts.map((fact) => (
              <div
                key={fact.label}
                className="rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-3 dark:border-amber-100/10 dark:bg-white/[0.04]"
              >
                <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-300 dark:text-stone-400">
                  {fact.label}
                </dt>
                <dd className="mt-1 text-xs font-bold leading-snug text-white dark:text-[#f7f4ee] sm:text-sm">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Matched Programs / Subjects Band */}
      <section className="bg-[#e9eff6] py-7 dark:bg-[#0b0a08] sm:py-11 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-7">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                Available {isTutoring ? "Subjects" : "Courses"} · {programs.length}
              </p>
              <h2 className="mt-1 font-display text-xl font-extrabold text-primary dark:text-[#f7f4ee] sm:text-2xl lg:text-3xl">
                Explore {hub.shortLabel} Programs
              </h2>
            </div>
            <Link
              href={parentHref}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary transition hover:text-primary-light dark:text-accent"
            >
              <span>Browse All {parentLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5">
            {programs.map((program) => {
              const meta = categoryMap.get(program.category);
              return (
                <ProgramCard
                  key={program.id}
                  program={program}
                  categoryMeta={meta}
                  href={getProgramHref(program, meta, allPrograms)}
                  showCategoryLabel={!isTutoring}
                />
              );
            })}
          </div>

          {/* Editorial Overview + Highlights */}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-12">
            <article className="rounded-2xl border border-slate-300/85 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none sm:p-7 lg:col-span-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                How Scholarlink Teaches
              </p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee] sm:text-2xl">
                {hub.overviewHeading}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700 dark:text-stone-300">
                {hub.overviewParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </article>

            <div className="rounded-2xl border border-slate-300/85 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none sm:p-7 lg:col-span-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                Key Highlights
              </p>
              <h3 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee]">
                Why Families Choose This Track
              </h3>
              <ul className="mt-4 space-y-3">
                {hub.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-stone-200 sm:text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Matched Tutors */}
          {tutors.length > 0 ? (
            <div className="mt-8 rounded-2xl border border-slate-300/85 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none sm:p-7 lg:mt-10">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                    Vetted Specialists
                  </p>
                  <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee] sm:text-xl">
                    Meet Tutors in {hub.shortLabel}
                  </h2>
                </div>
                <Link
                  href="/tutors"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary transition hover:text-primary-light dark:text-accent"
                >
                  <span>View All Tutors</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {tutors.map((tutor) => {
                  const tutorName = getTutorName(tutor);
                  return (
                    <Link
                      key={tutor.id}
                      href={getTutorHref(tutor, allTutors)}
                      className="group flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/75 p-3.5 transition hover:border-primary/45 hover:bg-white dark:border-amber-100/10 dark:bg-white/[0.03] dark:hover:border-amber-300/45"
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-slate-200 transition group-hover:ring-accent dark:ring-amber-100/15">
                        <Image
                          src={getTutorImage(tutor)}
                          alt={tutorName}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-extrabold text-primary transition group-hover:text-primary-light dark:text-[#f7f4ee] dark:group-hover:text-accent">
                          {tutorName}
                        </p>
                        <p className="truncate text-[11px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
                          {getTutorRole(tutor)}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-stone-400">
                          {getTutorDegree(tutor)}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary dark:text-stone-500 dark:group-hover:text-accent" />
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* FAQs + Related Hubs */}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:mt-10 lg:grid-cols-12">
            <section className="rounded-2xl border border-slate-300/85 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none sm:p-7 lg:col-span-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                Frequently Asked Questions
              </p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee] sm:text-xl">
                Common Questions About {hub.shortLabel}
              </h2>
              <dl className="mt-4 divide-y divide-slate-200/85 dark:divide-amber-100/10">
                {hub.faqs.map((faq, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                    <dt className="text-sm font-extrabold text-primary dark:text-[#f7f4ee]">
                      {faq.question}
                    </dt>
                    <dd className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-stone-300 sm:text-sm">
                      {faq.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <aside className="flex flex-col justify-between gap-5 rounded-2xl border border-primary/20 bg-white p-5 shadow-sm dark:border-amber-300/25 dark:bg-[#161410] dark:shadow-none sm:p-7 lg:col-span-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                  Related Pathways
                </p>
                <h3 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee]">
                  Explore More Tracks
                </h3>
                <ul className="mt-3.5 space-y-2">
                  {relatedHubConfigs.map((related) => (
                    <li key={related.slug}>
                      <Link
                        href={related.path}
                        className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-slate-50/75 px-3.5 py-2.5 text-xs font-bold text-primary transition hover:border-primary/40 hover:bg-white dark:border-amber-100/10 dark:bg-white/[0.03] dark:text-stone-200 dark:hover:border-accent/50 dark:hover:text-accent"
                      >
                        <span className="truncate">{related.shortLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary dark:group-hover:text-accent" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-slate-200/85 pt-5 dark:border-amber-100/10">
                <p className="text-xs leading-relaxed text-slate-600 dark:text-stone-300">
                  Ready to try a complimentary 1-on-1 live class?
                </p>
                <Link
                  href={requestHref}
                  className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-xs font-extrabold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light sm:text-sm"
                >
                  <span>{hub.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
