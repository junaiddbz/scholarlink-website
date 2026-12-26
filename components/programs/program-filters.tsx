"use client";

import {
  ChevronDown,
  GraduationCap,
  Laptop,
  Layers,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import type { ProgramCategory, ProgramCategoryMeta } from "@/lib/programs";
import { getCategoryTheme, type CategoryThemeStyles } from "@/lib/program-themes";
import { cn } from "@/lib/utils";
import {
  ALL_CATEGORIES_ID,
  CURRICULUM_FILTERS,
  LEVEL_FILTERS,
  type CurriculumFilterId,
  type LevelFilterId,
  type PillarFilter,
} from "@/components/programs/program-filter-utils";

export interface CategoryTabItem extends ProgramCategoryMeta {
  count: number;
}

export type CatalogHubMode = "all" | "tutoring" | "course";

interface ProgramFiltersProps {
  mode: CatalogHubMode;
  activeType: PillarFilter;
  activeCategory: ProgramCategory;
  activeLevel: LevelFilterId;
  activeCurriculum: CurriculumFilterId;
  activeTheme: CategoryThemeStyles | null;
  categoryTabs: CategoryTabItem[];
  pillarCounts: { all: number; tutoring: number; course: number };
  visibleCount: number;
  isSearching: boolean;
  hasActiveFilters: boolean;
  showMobileCategoryCue: boolean;
  onSelectType: (type: PillarFilter) => void;
  onSelectCategory: (categoryId: ProgramCategory) => void;
  onSelectLevel: (level: LevelFilterId) => void;
  onSelectCurriculum: (curriculum: CurriculumFilterId) => void;
  onMobileCategoryInteract: () => void;
  onResetFilters: () => void;
}

export function ProgramFilters({
  mode,
  activeType,
  activeCategory,
  activeLevel,
  activeCurriculum,
  activeTheme,
  categoryTabs,
  pillarCounts,
  visibleCount,
  isSearching,
  hasActiveFilters,
  showMobileCategoryCue,
  onSelectType,
  onSelectCategory,
  onSelectLevel,
  onSelectCurriculum,
  onMobileCategoryInteract,
  onResetFilters,
}: ProgramFiltersProps) {
  const effectiveType: PillarFilter = mode === "all" ? activeType : mode;
  const itemUnit =
    effectiveType === "tutoring"
      ? visibleCount === 1
        ? "subject"
        : "subjects"
      : effectiveType === "course"
        ? visibleCount === 1
          ? "course"
          : "courses"
        : visibleCount === 1
          ? "program"
          : "programs";

  const courseTotal = pillarCounts.course;

  const renderCountAndReset = (compact = false) => {
    if (!hasActiveFilters) {
      return null;
    }
    return (
      <div
        className={cn(
          "flex items-center gap-2.5",
          compact ? "justify-between px-1 text-[11px]" : "shrink-0 text-xs"
        )}
      >
        <span className="font-medium text-slate-600 dark:text-slate-400">
          Showing{" "}
          <strong className="font-bold text-primary dark:text-white">
            {visibleCount}
          </strong>{" "}
          {itemUnit}
        </span>
        <button
          type="button"
          onClick={onResetFilters}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white font-bold text-primary transition hover:border-primary/60 dark:border-white/15 dark:bg-white/5 dark:text-accent",
            compact ? "px-2.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-[11px]"
          )}
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>
    );
  };

  const renderBoardChips = () => (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
        <GraduationCap className="h-3.5 w-3.5 text-primary dark:text-accent" />
        <span>Board</span>
      </span>
      {CURRICULUM_FILTERS.map((curr) => {
        const selected = activeCurriculum === curr.id;
        return (
          <button
            key={curr.id}
            type="button"
            onClick={() => onSelectCurriculum(curr.id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-bold transition-all",
              selected
                ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                : "border-slate-300/90 bg-slate-100/75 text-primary hover:border-primary/50 hover:bg-white dark:border-white/15 dark:bg-[#111115] dark:text-slate-200 dark:hover:border-accent/50"
            )}
          >
            {curr.shortLabel}
          </button>
        );
      })}
    </div>
  );

  const renderCourseTracksAndLevel = () => (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectCategory(ALL_CATEGORIES_ID)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all",
            !isSearching && activeCategory === ALL_CATEGORIES_ID
              ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
              : "border-slate-300/90 bg-slate-100/75 text-primary hover:border-primary/50 hover:bg-white dark:border-white/15 dark:bg-[#111115] dark:text-slate-100 dark:hover:border-accent/50"
          )}
        >
          <span>All Courses</span>
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
              !isSearching && activeCategory === ALL_CATEGORIES_ID
                ? "bg-white/20 text-white dark:bg-primary/15 dark:text-primary"
                : "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300"
            )}
          >
            {courseTotal}
          </span>
        </button>

        {categoryTabs.map((category) => {
          const isActive = !isSearching && activeCategory === category.id;
          const catTheme = getCategoryTheme(category);
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectCategory(category.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all",
                isActive
                  ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                  : "border-slate-300/90 bg-slate-100/75 text-primary hover:border-primary/50 hover:bg-white dark:border-white/15 dark:bg-[#111115] dark:text-slate-100 dark:hover:border-accent/50"
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  isActive
                    ? "bg-accent dark:bg-primary"
                    : catTheme.accentBarClassName
                )}
                aria-hidden="true"
              />
              <span>{category.title}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                  isActive
                    ? "bg-white/20 text-white dark:bg-primary/15 dark:text-primary"
                    : "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300"
                )}
              >
                {category.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact Level Select (replaces 4 noisy buttons) */}
      <div className="flex items-center gap-2.5">
        <div className="relative">
          <label htmlFor="desktop-level-filter" className="sr-only">
            Filter courses by skill level
          </label>
          <SlidersHorizontal
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400"
          />
          <select
            id="desktop-level-filter"
            value={activeLevel}
            onChange={(event) => onSelectLevel(event.target.value as LevelFilterId)}
            className={cn(
              "h-8 appearance-none rounded-full border pl-8 pr-7 text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-accent/40",
              activeLevel !== "all"
                ? "border-primary/50 bg-primary/[0.06] text-primary dark:border-accent/50 dark:bg-accent/15 dark:text-accent"
                : "border-slate-300/90 bg-slate-50 text-slate-700 hover:border-primary/40 hover:text-primary dark:border-white/15 dark:bg-[#141419] dark:text-slate-200"
            )}
          >
            {LEVEL_FILTERS.map((levelItem) => (
              <option
                key={levelItem.id}
                value={levelItem.id}
                className="bg-white text-slate-900 dark:bg-[#141419] dark:text-white"
              >
                Level: {levelItem.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400"
          />
        </div>

        {mode === "course" ? renderCountAndReset(false) : null}
      </div>
    </div>
  );

  return (
    <section className="border-b border-slate-300/80 bg-white py-3 shadow-[0_2px_10px_-6px_rgba(0,40,85,0.12)] dark:border-white/10 dark:bg-[#09090b] dark:shadow-none md:py-3.5">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* ================= MOBILE (< md) ================= */}
        <div className="space-y-2 md:hidden">
          {mode === "all" ? (
            <div
              role="tablist"
              aria-label="Program type"
              className="grid grid-cols-3 rounded-full border border-slate-300/90 bg-slate-100 p-0.5 dark:border-white/15 dark:bg-[#141419]"
            >
              {(
                [
                  { id: "all", label: `All (${pillarCounts.all})` },
                  { id: "tutoring", label: `Academic (${pillarCounts.tutoring})` },
                  { id: "course", label: `Courses (${pillarCounts.course})` },
                ] as const
              ).map((pill) => {
                const selected = activeType === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => onSelectType(pill.id)}
                    className={cn(
                      "rounded-full py-1.5 text-[11px] font-bold transition-all",
                      selected
                        ? "bg-primary text-white shadow-sm dark:bg-accent dark:text-primary"
                        : "text-slate-700 hover:text-primary dark:text-slate-300 dark:hover:text-white"
                    )}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          ) : null}

          {effectiveType === "tutoring" ? (
            <div className="relative">
              <label htmlFor="mobile-curriculum-filter" className="sr-only">
                Filter by exam board or curriculum
              </label>
              <GraduationCap
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-primary dark:text-accent"
              />
              <select
                id="mobile-curriculum-filter"
                value={activeCurriculum}
                onChange={(event) =>
                  onSelectCurriculum(event.target.value as CurriculumFilterId)
                }
                className={cn(
                  "h-10 w-full appearance-none truncate rounded-full border pl-10 pr-8 text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-accent/40",
                  activeCurriculum !== "all"
                    ? "border-primary/45 bg-primary/[0.06] text-primary dark:border-accent/50 dark:bg-accent/15 dark:text-accent"
                    : "border-slate-300 bg-slate-50 text-primary dark:border-white/15 dark:bg-[#141419] dark:text-white"
                )}
              >
                {CURRICULUM_FILTERS.map((curr) => (
                  <option
                    key={curr.id}
                    value={curr.id}
                    className="bg-white text-slate-900 dark:bg-[#141419] dark:text-white"
                  >
                    {curr.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-600 dark:text-slate-400"
              />
            </div>
          ) : effectiveType === "course" ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="relative min-w-0">
                <label htmlFor="mobile-category-filter" className="sr-only">
                  Filter by course category
                </label>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 z-10 flex h-2 w-2 -translate-y-1/2 items-center justify-center"
                >
                  {showMobileCategoryCue ? (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-80" />
                  ) : null}
                  <span
                    className={cn(
                      "relative inline-flex h-2 w-2 rounded-full",
                      showMobileCategoryCue
                        ? "bg-accent"
                        : activeTheme
                          ? activeTheme.accentBarClassName
                          : "bg-primary dark:bg-accent"
                    )}
                  />
                </span>
                <select
                  id="mobile-category-filter"
                  value={isSearching ? ALL_CATEGORIES_ID : activeCategory}
                  onPointerDown={onMobileCategoryInteract}
                  onFocus={onMobileCategoryInteract}
                  onChange={(event) => {
                    onMobileCategoryInteract();
                    onSelectCategory(event.target.value as ProgramCategory);
                  }}
                  className={cn(
                    "h-[38px] w-full appearance-none truncate rounded-xl border pl-7 pr-7 text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-accent/40",
                    showMobileCategoryCue
                      ? "mobile-gold-breathe border-accent bg-amber-50/75 text-primary dark:border-accent dark:bg-accent/[0.12] dark:text-white"
                      : !isSearching && activeCategory !== ALL_CATEGORIES_ID
                        ? "border-primary/45 bg-primary/[0.06] text-primary dark:border-accent/50 dark:bg-accent/15 dark:text-accent"
                        : "border-slate-300 bg-slate-50 text-primary dark:border-white/15 dark:bg-[#141419] dark:text-white"
                  )}
                >
                  <option
                    value={ALL_CATEGORIES_ID}
                    className="bg-white text-slate-900 dark:bg-[#141419] dark:text-white"
                  >
                    All Courses ({courseTotal})
                  </option>
                  {categoryTabs.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                      className="bg-white text-slate-900 dark:bg-[#141419] dark:text-white"
                    >
                      {category.title} ({category.count})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 transition-colors",
                    showMobileCategoryCue
                      ? "text-accent-dark dark:text-accent"
                      : "text-slate-600 dark:text-slate-400"
                  )}
                />
              </div>

              <div className="relative min-w-0">
                <label htmlFor="mobile-level-filter" className="sr-only">
                  Filter by skill level
                </label>
                <SlidersHorizontal
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                />
                <select
                  id="mobile-level-filter"
                  value={activeLevel}
                  onChange={(event) =>
                    onSelectLevel(event.target.value as LevelFilterId)
                  }
                  className={cn(
                    "h-[38px] w-full appearance-none truncate rounded-xl border pl-8 pr-7 text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-accent/40",
                    activeLevel !== "all"
                      ? "border-primary/45 bg-primary/[0.06] text-primary dark:border-accent/50 dark:bg-accent/15 dark:text-accent"
                      : "border-slate-300 bg-slate-50 text-primary dark:border-white/15 dark:bg-[#141419] dark:text-white"
                  )}
                >
                  {LEVEL_FILTERS.map((levelItem) => (
                    <option
                      key={levelItem.id}
                      value={levelItem.id}
                      className="bg-white text-slate-900 dark:bg-[#141419] dark:text-white"
                    >
                      Level: {levelItem.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-600 dark:text-slate-400"
                />
              </div>
            </div>
          ) : (
            /* mode="all" & activeType="all": 1 compact golden-breathing track selector */
            <div className="relative">
              <label htmlFor="mobile-all-track-filter" className="sr-only">
                Browse by learning track
              </label>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 z-10 flex h-2 w-2 -translate-y-1/2 items-center justify-center"
              >
                {showMobileCategoryCue ? (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-80" />
                ) : null}
                <span
                  className={cn(
                    "relative inline-flex h-2 w-2 rounded-full",
                    showMobileCategoryCue
                      ? "bg-accent"
                      : activeTheme
                        ? activeTheme.accentBarClassName
                        : "bg-primary dark:bg-accent"
                  )}
                />
              </span>
              <select
                id="mobile-all-track-filter"
                value={isSearching ? ALL_CATEGORIES_ID : activeCategory}
                onPointerDown={onMobileCategoryInteract}
                onFocus={onMobileCategoryInteract}
                onChange={(event) => {
                  onMobileCategoryInteract();
                  onSelectCategory(event.target.value as ProgramCategory);
                }}
                className={cn(
                  "h-10 w-full appearance-none truncate rounded-full border pl-7 pr-8 text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-accent/40",
                  showMobileCategoryCue
                    ? "mobile-gold-breathe border-accent bg-amber-50/75 text-primary dark:border-accent dark:bg-accent/[0.12] dark:text-white"
                    : !isSearching && activeCategory !== ALL_CATEGORIES_ID
                      ? "border-primary/45 bg-primary/[0.06] text-primary dark:border-accent/50 dark:bg-accent/15 dark:text-accent"
                      : "border-slate-300 bg-slate-50 text-primary dark:border-white/15 dark:bg-[#141419] dark:text-white"
                )}
              >
                <option
                  value={ALL_CATEGORIES_ID}
                  className="bg-white text-slate-900 dark:bg-[#141419] dark:text-white"
                >
                  Browse by Track — All ({pillarCounts.all})
                </option>
                {categoryTabs.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                    className="bg-white text-slate-900 dark:bg-[#141419] dark:text-white"
                  >
                    {category.title} ({category.count})
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 transition-colors",
                  showMobileCategoryCue
                    ? "text-accent-dark dark:text-accent"
                    : "text-slate-600 dark:text-slate-400"
                )}
              />
            </div>
          )}

          {renderCountAndReset(true)}
        </div>

        {/* ================= DESKTOP & TABLET (>= md) ================= */}
        <div className="hidden md:block">
          {mode === "tutoring" ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {renderBoardChips()}
              {renderCountAndReset(false)}
            </div>
          ) : mode === "course" ? (
            renderCourseTracksAndLevel()
          ) : (
            <div className="space-y-3">
              {/* Row 1: Calm 3-Way Switcher + Count */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Program type"
                  className="inline-flex items-center gap-1 rounded-full border border-slate-300/90 bg-slate-100 p-1 dark:border-white/15 dark:bg-[#141419]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeType === "all"}
                    onClick={() => onSelectType("all")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all",
                      activeType === "all"
                        ? "bg-primary text-white shadow-sm dark:bg-accent dark:text-primary"
                        : "text-slate-700 hover:text-primary dark:text-slate-300 dark:hover:text-white"
                    )}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>All Programs</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                        activeType === "all"
                          ? "bg-white/20 text-white dark:bg-primary/15 dark:text-primary"
                          : "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300"
                      )}
                    >
                      {pillarCounts.all}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeType === "tutoring"}
                    onClick={() => onSelectType("tutoring")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all",
                      activeType === "tutoring"
                        ? "bg-primary text-white shadow-sm dark:bg-accent dark:text-primary"
                        : "text-slate-700 hover:text-primary dark:text-slate-300 dark:hover:text-white"
                    )}
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span>Academic Tutoring</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                        activeType === "tutoring"
                          ? "bg-white/20 text-white dark:bg-primary/15 dark:text-primary"
                          : "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300"
                      )}
                    >
                      {pillarCounts.tutoring}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeType === "course"}
                    onClick={() => onSelectType("course")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all",
                      activeType === "course"
                        ? "bg-primary text-white shadow-sm dark:bg-accent dark:text-primary"
                        : "text-slate-700 hover:text-primary dark:text-slate-300 dark:hover:text-white"
                    )}
                  >
                    <Laptop className="h-3.5 w-3.5" />
                    <span>Courses</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                        activeType === "course"
                          ? "bg-white/20 text-white dark:bg-primary/15 dark:text-primary"
                          : "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300"
                      )}
                    >
                      {pillarCounts.course}
                    </span>
                  </button>
                </div>

                {renderCountAndReset(false)}
              </div>

              {/* Row 2 (Progressive Disclosure): Only when Academic Tutoring or Courses is selected */}
              {activeType === "tutoring" ? (
                <div className="border-t border-slate-200/80 pt-2.5 dark:border-white/10">
                  {renderBoardChips()}
                </div>
              ) : activeType === "course" ? (
                <div className="border-t border-slate-200/80 pt-2.5 dark:border-white/10">
                  {renderCourseTracksAndLevel()}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
