import type { CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  Globe,
  GraduationCap,
  Layers,
  MessageCircle,
  ShieldCheck,
  Star,
  Target,
  Users,
} from "lucide-react";
import {
  buildProgramWhatsappLink,
  formatFileSize,
  formatProgramBoardsSummary,
  formatTutoringSchedule,
  inferProgramCurricula,
  inferProgramType,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import {
  getProgramHref,
  type ProgramSeoEnrichment,
} from "@/lib/program-seo";
import {
  getCategoryTheme,
  getCustomFieldIcon,
  getProgramIcon,
} from "@/lib/program-themes";
import type { ReviewItem } from "@/lib/reviews";
import {
  COURSE_SEO_HUBS,
  TUTORING_SEO_HUBS,
} from "@/lib/seo-hubs";
import {
  getTutorDegree,
  getTutorHref,
  getTutorImage,
  getTutorName,
  getTutorRole,
  type TutorMember,
} from "@/lib/tutors";

interface ProgramDetailViewProps {
  program: Program;
  canonicalSlug: string;
  categoryMeta?: ProgramCategoryMeta;
  enrichment: ProgramSeoEnrichment;
  assignedTutors: TutorMember[];
  allTutors: TutorMember[];
  matchedReviews: ReviewItem[];
  relatedPrograms: Program[];
  allPrograms: Program[];
  categories: ProgramCategoryMeta[];
}

export function ProgramDetailView({
  program,
  canonicalSlug,
  categoryMeta,
  enrichment,
  assignedTutors,
  allTutors,
  matchedReviews,
  relatedPrograms,
  allPrograms,
  categories,
}: ProgramDetailViewProps) {
  const programType = inferProgramType(program, categoryMeta);
  const isTutoring = programType === "tutoring";
  const parentLabel = isTutoring ? "Academic Tutoring" : "Online Courses";
  const parentHref = isTutoring ? "/academic-tutoring" : "/courses";
  const curricula = inferProgramCurricula(program, categoryMeta);
  const boardsSummary = formatProgramBoardsSummary(curricula);
  const schedule = isTutoring
    ? formatTutoringSchedule(program.duration)
    : program.duration?.trim() || "Flexible weekly schedule";
  const classFormat =
    program.classFormat?.trim() ||
    (isTutoring ? "1-on-1 Live Online" : "1-on-1 & Small Group Live");

  const Icon = getProgramIcon(program.icon, program.category);
  const theme = getCategoryTheme(
    categoryMeta ?? { id: program.category, badgeClassName: "" }
  );

  const requestHref = `/request-tutor?source=${encodeURIComponent(
    `seo-${canonicalSlug}`
  )}&programType=${encodeURIComponent(programType)}&courseId=${encodeURIComponent(
    program.id
  )}&courseTitle=${encodeURIComponent(program.title)}&category=${encodeURIComponent(
    program.category
  )}`;

  const whatsappHref = buildProgramWhatsappLink(program, categoryMeta?.title);
  const hasPdfPlan = Boolean(program.planPdfUrl?.trim());
  const pdfUrl = hasPdfPlan
    ? `/api/programs/${encodeURIComponent(program.id)}/plan`
    : "";
  const pdfSize = formatFileSize(program.planPdfSizeBytes);
  const pdfLabel = program.planPdfLabel?.trim() || "Download Course Syllabus (PDF)";

  const publishedReviews = matchedReviews.filter(
    (r) => r.isPublished && r.rating > 0
  );
  const avgRating =
    publishedReviews.length > 0
      ? (
          publishedReviews.reduce((sum, r) => sum + r.rating, 0) /
          publishedReviews.length
        ).toFixed(1)
      : null;

  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));
  const relevantHubs = isTutoring ? TUTORING_SEO_HUBS : COURSE_SEO_HUBS;

  const factTiles = [
    {
      label: isTutoring ? "Boards & Levels" : "Skill Level",
      value: isTutoring ? boardsSummary : program.level || "All Levels",
      icon: isTutoring ? GraduationCap : Layers,
    },
    {
      label: isTutoring ? "Weekly Schedule" : "Course Duration",
      value: schedule,
      icon: Clock3,
    },
    {
      label: "Class Format",
      value: classFormat,
      icon: Users,
    },
    {
      label: "Languages",
      value: enrichment.teachingLanguages,
      icon: Globe,
    },
  ];

  return (
    <>
      {/* Editorial Hero Banner */}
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
          {/* Breadcrumbs */}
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
                {program.title}
              </li>
            </ol>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${theme.iconTileClassName}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent sm:text-xs">
                  {categoryMeta?.title ?? parentLabel}
                  {program.subcategory ? ` · ${program.subcategory}` : ""}
                </p>
                {avgRating ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                    <Star className="h-3 w-3 fill-accent text-accent" />
                    <span>
                      {avgRating} ({publishedReviews.length})
                    </span>
                  </span>
                ) : null}
              </div>

              <h1 className="mt-3 font-display text-2xl font-extrabold leading-[1.12] tracking-tight text-white dark:text-[#f7f4ee] sm:text-4xl lg:text-[2.75rem]">
                {enrichment.heroHeading}
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200/90 dark:text-stone-300 sm:text-base">
                {program.description}
              </p>

              {enrichment.examCodes && enrichment.examCodes.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {enrichment.examCodes.map((code) => (
                    <span
                      key={code}
                      className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-100"
                    >
                      {code}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Hero Primary Actions */}
            <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
              <Link
                href={requestHref}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-primary shadow-sm transition hover:bg-accent-light sm:px-6 sm:text-sm"
              >
                <span>Book Free Trial Demo</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold text-white transition hover:border-white/40 hover:bg-white/15 sm:text-sm"
              >
                <MessageCircle className="h-4 w-4 text-emerald-300" />
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </div>

          {/* At-a-Glance Quotable Fact Strip (Great for Parents + AI Search / GEO) */}
          <dl className="mt-6 grid grid-cols-2 gap-2.5 border-t border-white/15 pt-5 sm:mt-8 sm:grid-cols-4 sm:gap-3.5 sm:pt-6">
            {factTiles.map((tile) => {
              const TileIcon = tile.icon;
              return (
                <div
                  key={tile.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-3 dark:border-amber-100/10 dark:bg-white/[0.04]"
                >
                  <dt className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 dark:text-stone-400">
                    <TileIcon className="h-3.5 w-3.5 text-accent" />
                    <span>{tile.label}</span>
                  </dt>
                  <dd className="mt-1 text-xs font-bold leading-snug text-white dark:text-[#f7f4ee] sm:text-sm">
                    {tile.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </section>

      {/* Main Content Band */}
      <section className="bg-[#e9eff6] py-7 dark:bg-[#0b0a08] sm:py-11 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Primary Editorial Column */}
            <div className="space-y-6 lg:col-span-8">
              {/* Overview & Learning Outcomes */}
              <article className="rounded-2xl border border-slate-300/85 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none sm:p-7">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                  Program Overview
                </p>
                <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee] sm:text-2xl">
                  What Students Learn in {program.title}
                </h2>

                <div className="mt-3.5 space-y-3 text-sm leading-relaxed text-slate-700 dark:text-stone-300">
                  {enrichment.overviewParagraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>

                {/* Key Learning Outcomes */}
                <div className="mt-5 border-t border-slate-200/85 pt-5 dark:border-amber-100/10">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                    Key Outcomes &amp; Structure
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {enrichment.keyOutcomes.map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-stone-200"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Additional Program Metadata (Prerequisites, Ideal For, Custom Fields) */}
                {program.prerequisites?.trim() ||
                program.targetAudience?.trim() ||
                (program.customFields && program.customFields.length > 0) ? (
                  <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200/85 pt-5 dark:border-amber-100/10 sm:grid-cols-2">
                    {program.targetAudience?.trim() ? (
                      <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 dark:border-amber-100/10 dark:bg-white/[0.03]">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                          <Target className="h-3.5 w-3.5 text-primary dark:text-accent" />
                          <span>Ideal For</span>
                        </p>
                        <p className="mt-1 text-xs font-semibold text-primary dark:text-[#f7f4ee] sm:text-sm">
                          {program.targetAudience}
                        </p>
                      </div>
                    ) : null}

                    {program.prerequisites?.trim() ? (
                      <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 dark:border-amber-100/10 dark:bg-white/[0.03]">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                          <ShieldCheck className="h-3.5 w-3.5 text-primary dark:text-accent" />
                          <span>Prerequisites</span>
                        </p>
                        <p className="mt-1 text-xs font-semibold text-primary dark:text-[#f7f4ee] sm:text-sm">
                          {program.prerequisites}
                        </p>
                      </div>
                    ) : null}

                    {(program.customFields ?? []).map((field, idx) => {
                      const FieldIcon = getCustomFieldIcon(field.icon);
                      return (
                        <div
                          key={`${field.label}-${idx}`}
                          className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 dark:border-amber-100/10 dark:bg-white/[0.03]"
                        >
                          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                            <FieldIcon className="h-3.5 w-3.5 text-primary dark:text-accent" />
                            <span>{field.label}</span>
                          </p>
                          <p className="mt-1 text-xs font-semibold text-primary dark:text-[#f7f4ee] sm:text-sm">
                            {field.value}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </article>

              {/* Assigned / Matched Subject Tutors */}
              {assignedTutors.length > 0 ? (
                <section className="rounded-2xl border border-slate-300/85 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none sm:p-7">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                        Vetted Mentors
                      </p>
                      <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee] sm:text-xl">
                        Tutors Teaching {program.title}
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

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {assignedTutors.map((tutor) => {
                      const tutorHref = getTutorHref(tutor, allTutors);
                      const tutorName = getTutorName(tutor);
                      return (
                        <Link
                          key={tutor.id}
                          href={tutorHref}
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
                </section>
              ) : null}

              {/* Verified Subject Reviews */}
              {publishedReviews.length > 0 ? (
                <section className="rounded-2xl border border-slate-300/85 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none sm:p-7">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                        Verified Feedback
                      </p>
                      <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee] sm:text-xl">
                        Student &amp; Parent Reviews
                      </h2>
                    </div>
                    <Link
                      href="/reviews"
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary transition hover:text-primary-light dark:text-accent"
                    >
                      <span>All Reviews</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="mt-4 space-y-3">
                    {publishedReviews.slice(0, 3).map((review) => (
                      <blockquote
                        key={review.id}
                        className="rounded-2xl border border-slate-200/90 bg-slate-50/75 p-4 dark:border-amber-100/10 dark:bg-white/[0.03]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-extrabold text-primary dark:text-[#f7f4ee] sm:text-sm">
                            {review.authorName}
                          </p>
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/90 px-2 py-0.5 text-[11px] font-extrabold text-amber-900 dark:bg-accent/15 dark:text-accent">
                            <Star className="h-3 w-3 fill-current" />
                            <span>{review.rating.toFixed(1)}</span>
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-stone-300 sm:text-sm">
                          &ldquo;{review.content}&rdquo;
                        </p>
                      </blockquote>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* Frequently Asked Questions */}
              {enrichment.faqs.length > 0 ? (
                <section className="rounded-2xl border border-slate-300/85 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none sm:p-7">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                    Quick Answers
                  </p>
                  <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee] sm:text-xl">
                    Frequently Asked Questions
                  </h2>

                  <dl className="mt-4 divide-y divide-slate-200/85 dark:divide-amber-100/10">
                    {enrichment.faqs.map((faq, idx) => (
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
              ) : null}
            </div>

            {/* Sticky Action & Internal-Linking Sidebar */}
            <aside className="space-y-5 lg:col-span-4">
              <div className="rounded-2xl border border-primary/20 bg-white p-5 shadow-sm dark:border-amber-300/25 dark:bg-[#161410] dark:shadow-none lg:sticky lg:top-24">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                  Start With a Free Demo
                </p>
                <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-[#f7f4ee]">
                  Try {program.title} Risk-Free
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-stone-300 sm:text-sm">
                  Meet a vetted specialist tutor in a complimentary 1-on-1 live
                  session before choosing your weekly schedule.
                </p>

                <div className="mt-4 space-y-2.5">
                  <Link
                    href={requestHref}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-xs font-extrabold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light sm:text-sm"
                  >
                    <span>Book Free Trial Demo</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-emerald-600/35 bg-emerald-50 px-5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Inquire on WhatsApp</span>
                  </a>

                  {pdfUrl ? (
                    <a
                      href={pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-5 text-xs font-bold text-primary transition hover:border-primary dark:border-amber-100/15 dark:bg-white/5 dark:text-stone-200 dark:hover:border-accent"
                    >
                      <FileText className="h-3.5 w-3.5 text-primary dark:text-accent" />
                      <span className="truncate">
                        {pdfLabel}
                        {pdfSize ? ` (${pdfSize})` : ""}
                      </span>
                    </a>
                  ) : (
                    <a
                      href="/assets/docs/prospectus.pdf"
                      download
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-5 text-xs font-bold text-primary transition hover:border-primary dark:border-amber-100/15 dark:bg-white/5 dark:text-stone-200 dark:hover:border-accent"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Academy Prospectus</span>
                    </a>
                  )}
                </div>

                {/* Related Programs */}
                {relatedPrograms.length > 0 ? (
                  <div className="mt-6 border-t border-slate-200/85 pt-5 dark:border-amber-100/10">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                      Related {isTutoring ? "Subjects" : "Courses"}
                    </h3>
                    <ul className="mt-2.5 space-y-1.5">
                      {relatedPrograms.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={getProgramHref(
                              item,
                              categoryMap.get(item.category),
                              allPrograms
                            )}
                            className="group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-bold text-primary transition hover:bg-slate-100 dark:text-stone-200 dark:hover:bg-white/5 dark:hover:text-accent"
                          >
                            <span className="truncate">{item.title}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary dark:group-hover:text-accent" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {/* Specialty Hubs */}
                <div className="mt-5 border-t border-slate-200/85 pt-5 dark:border-amber-100/10">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400">
                    Explore Specialty Hubs
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {relevantHubs.map((hub) => (
                      <Link
                        key={hub.slug}
                        href={hub.path}
                        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-primary transition hover:border-primary/40 hover:bg-white dark:border-amber-100/15 dark:bg-white/5 dark:text-stone-300 dark:hover:border-accent/50 dark:hover:text-accent"
                      >
                        {hub.shortLabel}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-200/85 pt-4 dark:border-amber-100/10">
                  <Link
                    href={parentHref}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 transition hover:text-primary dark:text-stone-400 dark:hover:text-accent"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to All {parentLabel}</span>
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
