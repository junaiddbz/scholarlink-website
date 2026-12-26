"use client";

import { m } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  GraduationCap,
  Layers,
  Target,
  Users,
} from "lucide-react";
import {
  inferProgramType,
  resolveProgramPreviewSpecs,
  type Program,
  type ProgramCategoryMeta,
  type ProgramPreviewSpecIcon,
} from "@/lib/programs";
import {
  getCategoryTheme,
  getCustomFieldIcon,
  getProgramIcon,
} from "@/lib/program-themes";
import { cn } from "@/lib/utils";

interface ProgramCardProps {
  program: Program;
  categoryMeta?: ProgramCategoryMeta;
  badgeClassName?: string;
  showCategoryLabel?: boolean;
  onViewDetails: (program: Program) => void;
}

const PREVIEW_SPEC_ICONS: Record<ProgramPreviewSpecIcon, typeof Clock3> = {
  boards: GraduationCap,
  level: Layers,
  duration: Clock3,
  format: Users,
  audience: Target,
  custom: CheckCircle2,
};

export function ProgramCard({
  program,
  categoryMeta,
  badgeClassName,
  showCategoryLabel = false,
  onViewDetails,
}: ProgramCardProps) {
  const Icon = getProgramIcon(program.icon, program.category);
  const theme = getCategoryTheme(
    categoryMeta ?? { id: program.category, badgeClassName: badgeClassName ?? "" }
  );
  const resolvedBadgeClass = categoryMeta
    ? theme.badgeClassName
    : badgeClassName || theme.badgeClassName;

  const programType = inferProgramType(program, categoryMeta);
  const isTutoring = programType === "tutoring";
  const previewSpecs = resolveProgramPreviewSpecs(program, categoryMeta);
  const hasPdfPlan = Boolean(program.planPdfUrl?.trim());

  const handleCardKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onViewDetails(program);
    }
  };

  return (
    <m.article
      role="button"
      tabIndex={0}
      onClick={() => onViewDetails(program)}
      onKeyDown={handleCardKeyDown}
      aria-label={`View details for ${program.title}`}
      className={cn(
        "group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-300/85 bg-white p-4 shadow-[0_10px_28px_-16px_rgba(0,40,85,0.18)] transition-all duration-200 hover:border-primary/45 hover:shadow-[0_18px_38px_-16px_rgba(0,40,85,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.06)] dark:hover:border-amber-300/45 dark:hover:bg-[#1e1b16] sm:p-5 sm:hover:-translate-y-0.5 lg:p-6"
      )}
    >
      {/* Subtle top hover accent bar (Matches TutorCard) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary via-accent to-primary opacity-0 transition-opacity duration-200 group-hover:opacity-100"
      />

      {/* Top Row: Category-Themed Icon + Context Pill */}
      <div className="mb-3 flex items-start justify-between gap-2.5 sm:mb-4">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 sm:h-11 sm:w-11",
              theme.iconTileClassName
            )}
          >
            <Icon className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              {showCategoryLabel && categoryMeta
                ? categoryMeta.title
                : program.subcategory}
            </span>
            <h3 className="mt-0.5 line-clamp-1 font-display text-[15px] font-extrabold leading-tight text-primary transition-colors group-hover:text-primary-light dark:text-white dark:group-hover:text-accent sm:hidden">
              {program.title}
            </h3>
          </div>
        </div>

        {!isTutoring ? (
          <span
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold sm:py-1 sm:text-[11px]",
              resolvedBadgeClass
            )}
          >
            {program.level}
          </span>
        ) : null}
      </div>

      {/* Desktop/Tablet Title */}
      <h3 className="mb-2 hidden font-display text-lg font-extrabold leading-snug text-primary transition-colors group-hover:text-primary-light dark:text-white dark:group-hover:text-accent sm:block">
        {program.title}
      </h3>

      {/* Concise Description */}
      <p className="mb-3.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:mb-4 sm:line-clamp-3 sm:text-sm">
        {program.description}
      </p>

      {/* Quick-Scan Metadata Row (Auto defaults or Admin-selected up to 2 specs) */}
      {previewSpecs.length > 0 ? (
        <div className="mb-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-slate-600 dark:font-medium dark:text-slate-400 sm:mb-4 sm:text-xs">
          {previewSpecs.map((spec) => {
            const SpecIcon =
              spec.icon === "custom"
                ? getCustomFieldIcon(spec.customIcon)
                : PREVIEW_SPEC_ICONS[spec.icon];

            return (
              <span
                key={spec.key}
                title={`${spec.label}: ${spec.text}`}
                className="inline-flex min-w-0 items-center gap-1"
              >
                <SpecIcon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                <span className="truncate">{spec.text}</span>
              </span>
            );
          })}
        </div>
      ) : null}

      {/* Minimal Editorial Footer — Quiet Proof Badge (Left) + Subtle View details → (Right) */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
        <div className="flex min-w-0 items-center gap-1.5">
          {hasPdfPlan ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
              <FileText className="h-2.5 w-2.5 text-primary dark:text-accent" />
              <span>Syllabus PDF</span>
            </span>
          ) : null}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary/85 transition-colors group-hover:text-primary dark:text-slate-300 dark:group-hover:text-accent">
          <span>View details</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </div>
    </m.article>
  );
}
