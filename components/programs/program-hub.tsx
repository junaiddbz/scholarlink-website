"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
  ArrowRight,
  Download,
  GraduationCap,
  Laptop,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  inferProgramCurricula,
  inferProgramType,
  normalizeToken,
  type Program,
  type ProgramCategory,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import { getProgramHref } from "@/lib/program-seo";
import { COURSE_SEO_HUBS, TUTORING_SEO_HUBS } from "@/lib/seo-hubs";
import { getCategoryIcon, getCategoryTheme } from "@/lib/program-themes";
import { cn } from "@/lib/utils";
import { PageBanner } from "@/components/layout/page-banner";
import { ProgramCard } from "@/components/programs/program-card";
import {
  ProgramFilters,
  type CatalogHubMode,
} from "@/components/programs/program-filters";
import {
  ALL_CATEGORIES_ID,
  matchesCurriculumFilter,
  matchesLevelFilter,
  parsePillarParam,
  resolveCategoryFromQuery,
  type CurriculumFilterId,
  type LevelFilterId,
  type PillarFilter,
} from "@/components/programs/program-filter-utils";
import { ProgramModal } from "@/components/programs/program-modal";
import { useCatalogData } from "@/hooks/use-catalog-data";
import { useReviewsData } from "@/hooks/use-reviews-data";
import { useTutorsData } from "@/hooks/use-tutors-data";
import type { ReviewItem } from "@/lib/reviews";
import type { TutorMember } from "@/lib/tutors";

interface ProgramHubProps {
  mode?: CatalogHubMode;
  initialCategories?: ProgramCategoryMeta[];
  initialPrograms?: Program[];
  initialReviews?: ReviewItem[];
  initialTutors?: TutorMember[];
}

interface ProgramHubQueryParams {
  type: string | null;
  category: string | null;
  q: string | null;
  programId: string | null;
}

/**
 * Isolated query-param reader wrapped in <Suspense fallback={null}> so the main
 * ProgramHub renders 100% synchronously in SSR HTML (zero Suspense bailout).
 */
function ProgramHubQuerySync({
  onParams,
}: {
  onParams: (params: ProgramHubQueryParams) => void;
}) {
  const searchParams = useSearchParams();
  const type = searchParams.get("type");
  const category = searchParams.get("category");
  const q = searchParams.get("q");
  const programId = searchParams.get("program") ?? searchParams.get("course");

  useEffect(() => {
    onParams({ type, category, q, programId });
  }, [category, onParams, programId, q, type]);

  return null;
}

export function ProgramHub({
  mode = "all",
  initialCategories,
  initialPrograms,
  initialReviews,
  initialTutors,
}: ProgramHubProps) {
  const { categories, programs, loading } = useCatalogData({
    categories: initialCategories,
    programs: initialPrograms,
  });
  const { reviews } = useReviewsData(initialReviews);
  const { tutors } = useTutorsData(initialTutors);

  const [queryState, setQueryState] = useState<ProgramHubQueryParams>({
    type: null,
    category: null,
    q: null,
    programId: null,
  });

  const handleQuerySync = useCallback((next: ProgramHubQueryParams) => {
    setQueryState((prev) =>
      prev.type === next.type &&
      prev.category === next.category &&
      prev.q === next.q &&
      prev.programId === next.programId
        ? prev
        : next
    );
  }, []);

  const requestedType = queryState.type;
  const requestedCategory = queryState.category;
  const requestedQuery = queryState.q;
  const requestedProgramId = queryState.programId;

  const fallbackCategory = ALL_CATEGORIES_ID as ProgramCategory;
  const requestedCategoryToken = normalizeToken(requestedCategory);
  const validRequestedCategory = resolveCategoryFromQuery(
    requestedCategory,
    categories,
    fallbackCategory
  ) as ProgramCategory;

  const [activeType, setActiveType] = useState<PillarFilter>(() =>
    mode === "all" ? "all" : mode
  );
  const [activeCategory, setActiveCategory] =
    useState<ProgramCategory>(fallbackCategory);
  const [activeLevel, setActiveLevel] = useState<LevelFilterId>("all");
  const [activeCurriculum, setActiveCurriculum] =
    useState<CurriculumFilterId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProgram, setSelectedProgram] = useState<Program | null>(null);
  const [lastSyncedQueryToken, setLastSyncedQueryToken] = useState("");
  const [lastSyncedTypeParam, setLastSyncedTypeParam] = useState("");
  const [lastSyncedSearchParam, setLastSyncedSearchParam] = useState("");
  const [deepLinkHandled, setDeepLinkHandled] = useState(false);
  const [hasInteractedMobileCategory, setHasInteractedMobileCategory] =
    useState(false);

  useEffect(() => {
    const incomingQ = requestedQuery?.trim() ?? "";
    if (incomingQ && incomingQ !== lastSyncedSearchParam) {
      setSearchQuery(incomingQ);
      setLastSyncedSearchParam(incomingQ);
    }
  }, [lastSyncedSearchParam, requestedQuery]);

  const effectiveType: PillarFilter = mode === "all" ? activeType : mode;
  const basePath = mode === "tutoring" ? "/academic-tutoring" : "/courses";
  const itemParamKey = mode === "course" ? "course" : "program";

  const syncBrowserUrl = useCallback(
    (next: {
      type: PillarFilter;
      category: ProgramCategory;
      q: string;
      programId: string | null;
    }) => {
      if (typeof window === "undefined") {
        return;
      }
      const params = new URLSearchParams();
      if (mode === "all" && next.type !== "all") {
        params.set("type", next.type);
      }
      if (
        mode !== "tutoring" &&
        next.category &&
        next.category !== ALL_CATEGORIES_ID
      ) {
        params.set("category", next.category);
      }
      if (next.q.trim()) {
        params.set("q", next.q.trim());
      }
      if (next.programId) {
        params.set(itemParamKey, next.programId);
      }
      const queryString = params.toString();
      const target = queryString ? `${basePath}?${queryString}` : basePath;
      if (`${window.location.pathname}${window.location.search}` !== target) {
        window.history.replaceState(null, "", target);
      }
    },
    [basePath, itemParamKey, mode]
  );

  useEffect(() => {
    if (mode !== "all") {
      setActiveType(mode);
      return;
    }
    const incoming = requestedType ?? "";
    if (incoming !== lastSyncedTypeParam) {
      setActiveType(parsePillarParam(requestedType));
      setActiveLevel("all");
      setActiveCurriculum("all");
      setLastSyncedTypeParam(incoming);
    }
  }, [lastSyncedTypeParam, mode, requestedType]);

  useEffect(() => {
    if (mode === "tutoring") {
      if (activeCategory !== ALL_CATEGORIES_ID) {
        setActiveCategory(fallbackCategory);
      }
      return;
    }

    if (activeCategory === ALL_CATEGORIES_ID && !requestedCategoryToken) {
      return;
    }

    const hasActiveCategory =
      activeCategory === ALL_CATEGORIES_ID ||
      categories.some((category) => category.id === activeCategory);

    if (!requestedCategoryToken) {
      if (!hasActiveCategory) {
        setActiveCategory(fallbackCategory);
      }
      setLastSyncedQueryToken("");
      return;
    }

    const queryChanged = lastSyncedQueryToken !== requestedCategoryToken;

    if (queryChanged || !hasActiveCategory) {
      setActiveCategory(validRequestedCategory);
    }

    setLastSyncedQueryToken(requestedCategoryToken);
  }, [
    activeCategory,
    categories,
    fallbackCategory,
    lastSyncedQueryToken,
    mode,
    requestedCategoryToken,
    validRequestedCategory,
  ]);

  useEffect(() => {
    if (deepLinkHandled || !requestedProgramId || programs.length === 0) {
      return;
    }
    const found = programs.find((item) => item.id === requestedProgramId);
    if (found) {
      setSelectedProgram(found);
      setDeepLinkHandled(true);
    } else if (!loading) {
      setDeepLinkHandled(true);
    }
  }, [deepLinkHandled, loading, programs, requestedProgramId]);

  const categoryMetaMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  const activeMeta = useMemo(
    () => categories.find((category) => category.id === activeCategory),
    [activeCategory, categories]
  );

  const enrichedPrograms = useMemo(
    () =>
      programs.map((program) => {
        const meta = categoryMetaMap.get(program.category);
        return {
          program,
          meta,
          programType: inferProgramType(program, meta),
          curricula: inferProgramCurricula(program, meta),
        };
      }),
    [categoryMetaMap, programs]
  );

  const pillarCounts = useMemo(() => {
    let tutoring = 0;
    let course = 0;
    for (const item of enrichedPrograms) {
      if (item.programType === "tutoring") tutoring += 1;
      else course += 1;
    }
    return { all: enrichedPrograms.length, tutoring, course };
  }, [enrichedPrograms]);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;
  const hasActiveFilters =
    isSearching ||
    (mode === "all" && activeType !== "all") ||
    activeCategory !== ALL_CATEGORIES_ID ||
    activeLevel !== "all" ||
    activeCurriculum !== "all";

  const categoryTabs = useMemo(() => {
    return categories
      .map((category) => {
        const count = enrichedPrograms.filter((entry) => {
          if (entry.program.category !== category.id) return false;
          if (effectiveType !== "all" && entry.programType !== effectiveType) {
            return false;
          }
          return true;
        }).length;
        return { ...category, count };
      })
      .filter((tab) => effectiveType === "all" || tab.count > 0);
  }, [categories, effectiveType, enrichedPrograms]);

  const filteredEntries = useMemo(() => {
    return enrichedPrograms.filter(({ program, meta, programType, curricula }) => {
      if (effectiveType !== "all" && programType !== effectiveType) {
        return false;
      }

      if (effectiveType === "tutoring") {
        if (!matchesCurriculumFilter(curricula, activeCurriculum)) {
          return false;
        }
      } else if (effectiveType === "course") {
        if (!matchesLevelFilter(program.level, activeLevel)) {
          return false;
        }
      }

      if (isSearching) {
        const categoryTitle = meta?.title ?? "";
        const customText = (program.customFields ?? [])
          .map((field) => `${field.label} ${field.value}`)
          .join(" ");
        const curriculaText = curricula.join(" ");
        const typeText =
          programType === "tutoring"
            ? "academic tutoring 1-on-1 tutor tuition school college"
            : "course skill course";
        const haystack = `${program.title} ${program.description} ${program.subcategory} ${program.level} ${categoryTitle} ${program.targetAudience ?? ""} ${customText} ${curriculaText} ${typeText}`.toLowerCase();
        return haystack.includes(trimmedQuery);
      }

      if (
        mode !== "tutoring" &&
        activeCategory !== ALL_CATEGORIES_ID &&
        program.category !== activeCategory
      ) {
        return false;
      }

      return true;
    });
  }, [
    activeCategory,
    activeCurriculum,
    activeLevel,
    effectiveType,
    enrichedPrograms,
    isSearching,
    mode,
    trimmedQuery,
  ]);

  const tutoringEntries = useMemo(
    () => filteredEntries.filter((e) => e.programType === "tutoring"),
    [filteredEntries]
  );

  const courseEntries = useMemo(
    () => filteredEntries.filter((e) => e.programType === "course"),
    [filteredEntries]
  );

  const showGroupedSections =
    mode === "all" &&
    activeType === "all" &&
    activeCategory === ALL_CATEGORIES_ID &&
    !isSearching &&
    tutoringEntries.length > 0 &&
    courseEntries.length > 0;

  const visiblePrograms = useMemo(() => {
    if (showGroupedSections) {
      return [
        ...tutoringEntries.map((e) => e.program),
        ...courseEntries.map((e) => e.program),
      ];
    }
    return filteredEntries.map((e) => e.program);
  }, [courseEntries, filteredEntries, showGroupedSections, tutoringEntries]);

  const handleSelectType = (nextType: PillarFilter) => {
    if (mode !== "all") {
      return;
    }
    setActiveType(nextType);
    setActiveLevel("all");
    setActiveCurriculum("all");

    let nextCategory = activeCategory;
    if (nextType === "tutoring") {
      nextCategory = ALL_CATEGORIES_ID;
      setActiveCategory(ALL_CATEGORIES_ID);
    } else if (nextType === "course" && activeCategory !== ALL_CATEGORIES_ID) {
      const stillHasItems = enrichedPrograms.some(
        (entry) =>
          entry.program.category === activeCategory && entry.programType === "course"
      );
      if (!stillHasItems) {
        nextCategory = ALL_CATEGORIES_ID;
        setActiveCategory(ALL_CATEGORIES_ID);
      }
    }

    syncBrowserUrl({
      type: nextType,
      category: nextCategory,
      q: searchQuery,
      programId: selectedProgram?.id ?? null,
    });
  };

  const handleSelectCategory = (categoryId: ProgramCategory) => {
    setSearchQuery("");
    setActiveCategory(categoryId);
    syncBrowserUrl({
      type: effectiveType,
      category: categoryId,
      q: "",
      programId: selectedProgram?.id ?? null,
    });
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    syncBrowserUrl({
      type: effectiveType,
      category: activeCategory,
      q: value,
      programId: selectedProgram?.id ?? null,
    });
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    if (mode === "all") {
      setActiveType("all");
    }
    setActiveCategory(ALL_CATEGORIES_ID);
    setActiveLevel("all");
    setActiveCurriculum("all");
    syncBrowserUrl({
      type: mode === "all" ? "all" : mode,
      category: ALL_CATEGORIES_ID,
      q: "",
      programId: selectedProgram?.id ?? null,
    });
  };

  const handleOpenProgram = (program: Program) => {
    setSelectedProgram(program);
    syncBrowserUrl({
      type: effectiveType,
      category: activeCategory,
      q: searchQuery,
      programId: program.id,
    });
  };

  const handleCloseProgram = () => {
    setSelectedProgram(null);
    syncBrowserUrl({
      type: effectiveType,
      category: activeCategory,
      q: searchQuery,
      programId: null,
    });
  };

  const resolvedSelectedProgram = useMemo(() => {
    if (!selectedProgram) {
      return null;
    }
    return programs.find((item) => item.id === selectedProgram.id) ?? selectedProgram;
  }, [programs, selectedProgram]);

  const selectedProgramIndex = useMemo(() => {
    if (!resolvedSelectedProgram) {
      return -1;
    }
    return visiblePrograms.findIndex((item) => item.id === resolvedSelectedProgram.id);
  }, [resolvedSelectedProgram, visiblePrograms]);

  const handleStepProgram = useCallback(
    (delta: number) => {
      if (visiblePrograms.length <= 1 || selectedProgramIndex < 0) {
        return;
      }
      const nextIndex =
        (selectedProgramIndex + delta + visiblePrograms.length) % visiblePrograms.length;
      const nextProgram = visiblePrograms[nextIndex];
      if (!nextProgram) {
        return;
      }
      setSelectedProgram(nextProgram);
      syncBrowserUrl({
        type: effectiveType,
        category: activeCategory,
        q: searchQuery,
        programId: nextProgram.id,
      });
    },
    [
      activeCategory,
      effectiveType,
      searchQuery,
      selectedProgramIndex,
      syncBrowserUrl,
      visiblePrograms,
    ]
  );

  const ActiveCategoryIcon = activeMeta ? getCategoryIcon(activeMeta) : null;
  const activeTheme = activeMeta ? getCategoryTheme(activeMeta) : null;
  const showMobileCategoryCue =
    !hasInteractedMobileCategory &&
    !isSearching &&
    activeCategory === ALL_CATEGORIES_ID;

  const bannerConfig =
    mode === "tutoring"
      ? {
          breadcrumbLabel: "Academic Tutoring",
          eyebrow: "1-on-1 Live Mentorship",
          title: "Academic Tutoring",
          description:
            "Personalized 1-on-1 tutoring matched to your exam board and pace.",
          searchPlaceholder: "Search subjects, e.g. Physics, Maths, IGCSE, Biology...",
          searchLabel: "Search academic subjects",
        }
      : mode === "course"
        ? {
            breadcrumbLabel: "Online Courses",
            eyebrow: "Structured Learning",
            title: "Online Courses",
            description:
              "Live online courses in AI, Coding, Languages, IELTS, Quran, and Creative Media.",
            searchPlaceholder: "Search courses, e.g. IELTS, Python, Canva, Nazra Quran, AI...",
            searchLabel: "Search courses",
          }
        : {
            breadcrumbLabel: "Programs",
            eyebrow: "Learning Programs",
            title: "Academic Tutoring & Courses",
            description:
              "1-on-1 school tutoring alongside structured skill courses.",
            searchPlaceholder: "Search Maths, IGCSE, IELTS, Quran, Python, Canva...",
            searchLabel: "Search all programs",
          };

  const renderAnySubjectCallout = () => (
    <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-primary/30 bg-white/90 px-4 py-4 shadow-[0_8px_22px_-18px_rgba(0,40,85,0.16)] dark:border-accent/30 dark:bg-[#111115] dark:shadow-none sm:mt-5 sm:flex-row sm:items-center sm:px-5">
      <div className="min-w-0">
        <p className="text-xs font-extrabold text-primary dark:text-white sm:text-sm">
          Need another school or college subject?
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          We match 1-on-1 tutors for Economics, Accounting, Computer Science, Calculus, SAT, and more.
        </p>
      </div>
      <Link
        href="/request-tutor?source=academic-any-subject&programType=tutoring"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
      >
        <span>Request Any Subject</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );

  const dedicatedHubs =
    mode === "tutoring"
      ? TUTORING_SEO_HUBS
      : mode === "course"
        ? COURSE_SEO_HUBS
        : [];

  return (
    <>
      <Suspense fallback={null}>
        <ProgramHubQuerySync onParams={handleQuerySync} />
      </Suspense>
      <PageBanner
        breadcrumbLabel={bannerConfig.breadcrumbLabel}
        eyebrow={bannerConfig.eyebrow}
        title={bannerConfig.title}
        description={bannerConfig.description}
      >
        <div className="max-w-xl space-y-2.5">
          <label htmlFor="program-search" className="sr-only">
            {bannerConfig.searchLabel}
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-300" />
            <input
              id="program-search"
              type="search"
              value={searchQuery}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder={bannerConfig.searchPlaceholder}
              className="w-full rounded-full border border-white/25 bg-white/10 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-slate-300 backdrop-blur-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 sm:py-3"
            />
            {isSearching ? (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                className="absolute right-2.5 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/15 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {mode === "tutoring" ? (
            <p className="text-[11px] font-semibold tracking-wide text-slate-300/95 sm:text-xs">
              <span className="text-white">O-Level, IGCSE / GCSE, A-Level, IB, Urdu &amp; English Medium</span>
            </p>
          ) : mode === "course" ? (
            <p className="text-[11px] font-semibold tracking-wide text-slate-300/95 sm:text-xs">
              <span className="text-accent">{pillarCounts.course}</span> Courses
              <span className="mx-2 text-slate-500">·</span>
              <span className="text-white">{categoryTabs.length} Categories</span>
            </p>
          ) : (
            <p className="text-[11px] font-semibold tracking-wide text-slate-300/95 sm:text-xs">
              <span className="text-accent">{pillarCounts.tutoring}</span> Academic Tutoring
              <span className="mx-2 text-slate-500">·</span>
              <span className="text-white">{pillarCounts.course}</span> Courses
              <span className="mx-2 hidden text-slate-500 sm:inline">·</span>
              <span className="hidden text-slate-200 sm:inline">
                {categories.length} Tracks
              </span>
            </p>
          )}

          {dedicatedHubs.length > 0 ? (
            <nav
              aria-label="Dedicated specialty hubs"
              className="flex flex-wrap items-center gap-1.5 pt-1"
            >
              {dedicatedHubs.map((hub) => (
                <Link
                  key={hub.slug}
                  href={hub.path}
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-slate-100 transition hover:border-accent/70 hover:bg-white/15 hover:text-accent"
                >
                  <span>{hub.shortLabel}</span>
                  <ArrowRight className="h-3 w-3 opacity-80" />
                </Link>
              ))}
            </nav>
          ) : null}
        </div>
      </PageBanner>

      <ProgramFilters
        mode={mode}
        activeType={activeType}
        activeCategory={activeCategory}
        activeLevel={activeLevel}
        activeCurriculum={activeCurriculum}
        activeTheme={activeTheme}
        categoryTabs={categoryTabs}
        pillarCounts={pillarCounts}
        visibleCount={visiblePrograms.length}
        isSearching={isSearching}
        hasActiveFilters={hasActiveFilters}
        showMobileCategoryCue={showMobileCategoryCue}
        onSelectType={handleSelectType}
        onSelectCategory={handleSelectCategory}
        onSelectLevel={setActiveLevel}
        onSelectCurriculum={setActiveCurriculum}
        onMobileCategoryInteract={() => setHasInteractedMobileCategory(true)}
        onResetFilters={handleResetFilters}
      />

      {/* Programs Grid Band */}
      <section className="bg-[#e9eff6] py-5 dark:bg-[#0b0a08] sm:py-10 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <p className="mb-4 text-xs font-semibold text-slate-600 dark:text-slate-400">
              Refreshing latest {mode === "course" ? "courses" : "programs"}...
            </p>
          ) : null}

          {isSearching ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 md:mb-7">
              <p className="text-sm font-semibold text-primary dark:text-white">
                Found{" "}
                <span className="text-accent-dark dark:text-accent">
                  {visiblePrograms.length}
                </span>{" "}
                {visiblePrograms.length === 1 ? "result" : "results"} matching &ldquo;
                {searchQuery.trim()}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                className="text-xs font-bold text-primary underline-offset-2 hover:underline dark:text-accent"
              >
                Clear search
              </button>
            </div>
          ) : mode !== "tutoring" && activeMeta && activeTheme && ActiveCategoryIcon ? (
            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-slate-300/85 bg-white px-4 py-3 shadow-[0_8px_22px_-16px_rgba(0,40,85,0.16)] dark:border-white/10 dark:bg-[#111115] dark:shadow-none sm:mb-7 sm:px-5 sm:py-3.5">
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                  activeTheme.iconTileClassName
                )}
              >
                <ActiveCategoryIcon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-primary dark:text-white sm:text-sm">
                  {activeMeta.title}
                </p>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {activeMeta.description}
                </p>
              </div>
            </div>
          ) : null}

          <AnimatePresence mode="wait" initial={false}>
            {visiblePrograms.length === 0 ? (
              <m.div
                key="empty-search"
                className="rounded-2xl border border-slate-300/85 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#111115]"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <p className="text-base font-extrabold text-primary dark:text-white">
                  {isSearching
                    ? `No exact match for "${searchQuery.trim()}"`
                    : "No items match the selected filters"}
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-700 dark:text-slate-300">
                  We also offer custom 1-on-1 academic tutoring for virtually any school
                  or college subject. Tell us what you need and we&apos;ll match a
                  specialist tutor.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link
                    href="/request-tutor?programType=tutoring"
                    className="rounded-full bg-accent px-5 py-2.5 text-xs font-bold text-primary transition hover:bg-accent-light"
                  >
                    Request Custom Subject
                  </Link>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="rounded-full border border-primary/30 bg-white px-5 py-2.5 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  >
                    Reset Filters
                  </button>
                </div>
              </m.div>
            ) : showGroupedSections ? (
              <m.div
                key="grouped-all"
                className="space-y-8 sm:space-y-12"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
              >
                {/* Pillar 1: Academic Tutoring */}
                <div>
                  <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-accent-dark dark:text-accent">
                        <GraduationCap className="h-3.5 w-3.5" />
                        <span>Academic Tutoring · {tutoringEntries.length} Core Tracks</span>
                      </div>
                      <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-white sm:text-2xl">
                        School, Exam Board &amp; College Tutoring
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                        Personalized 1-on-1 tutoring across Sciences, Maths, Humanities, and any school or college subject.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectType("tutoring")}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-white px-3.5 py-1.5 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-[#111115] dark:text-accent dark:hover:border-accent/50"
                    >
                      <span>Filter by Exam Board</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:gap-5 xl:grid-cols-3">
                    {tutoringEntries.map(({ program, meta }) => (
                      <ProgramCard
                        key={program.id}
                        program={program}
                        categoryMeta={meta}
                        href={getProgramHref(program, meta, programs)}
                        showCategoryLabel={false}
                        onViewDetails={handleOpenProgram}
                      />
                    ))}
                  </div>

                  {renderAnySubjectCallout()}
                </div>

                {/* Pillar 2: Courses */}
                <div className="border-t border-slate-300/70 pt-8 dark:border-white/10 sm:pt-10">
                  <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-accent-dark dark:text-accent">
                        <Laptop className="h-3.5 w-3.5" />
                        <span>Courses · {courseEntries.length} Courses</span>
                      </div>
                      <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-white sm:text-2xl">
                        Computer, Language, Quran &amp; Creative Media Courses
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                        Structured courses with clear milestones, hands-on practice, and downloadable syllabus PDFs.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectType("course")}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-white px-3.5 py-1.5 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-[#111115] dark:text-accent dark:hover:border-accent/50"
                    >
                      <span>Filter by Category</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:gap-5 xl:grid-cols-3">
                    {courseEntries.map(({ program, meta }) => (
                      <ProgramCard
                        key={program.id}
                        program={program}
                        categoryMeta={meta}
                        href={getProgramHref(program, meta, programs)}
                        showCategoryLabel
                        onViewDetails={handleOpenProgram}
                      />
                    ))}
                  </div>
                </div>
              </m.div>
            ) : (
              <m.div
                key={`${effectiveType}-${isSearching ? `search-${trimmedQuery}` : activeCategory}-${activeLevel}-${activeCurriculum}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
              >
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:gap-5 xl:grid-cols-3">
                  {visiblePrograms.map((program) => {
                    const meta = categoryMetaMap.get(program.category) ?? activeMeta;
                    return (
                      <ProgramCard
                        key={program.id}
                        program={program}
                        categoryMeta={meta}
                        href={getProgramHref(program, meta, programs)}
                        showCategoryLabel={
                          effectiveType !== "tutoring" &&
                          (isSearching || activeCategory === ALL_CATEGORIES_ID)
                        }
                        onViewDetails={handleOpenProgram}
                      />
                    );
                  })}
                </div>

                {effectiveType === "tutoring" && !isSearching
                  ? renderAnySubjectCallout()
                  : null}
              </m.div>
            )}
          </AnimatePresence>

          {/* Bottom Editorial Conversion & Prospectus Banner */}
          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-300/85 bg-white p-5 shadow-[0_10px_28px_-18px_rgba(0,40,85,0.18)] dark:border-white/10 dark:bg-[#111115] dark:shadow-none sm:mt-12 sm:flex-row sm:items-center sm:p-6 lg:p-7">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-dark dark:text-accent">
                {mode === "course"
                  ? "Course Guidance & Brochure"
                  : "Custom Tutoring & Brochure"}
              </p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-white sm:text-xl">
                {mode === "course"
                  ? "Not sure which course fits your goals or skill level?"
                  : "Looking for a specific subject, exam board, or custom syllabus?"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                {mode === "course"
                  ? "Tell us your goals and schedule, and we'll recommend the best course track and arrange a free live demo session."
                  : "Share your student's grade, curriculum, and schedule, and we'll match a dedicated tutor and arrange a free live demo class."}
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:shrink-0">
              <a
                href="/assets/docs/prospectus.pdf"
                download
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-primary/30 bg-white px-4 py-2.5 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary/5 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-accent dark:hover:text-accent sm:flex-none"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Prospectus (PDF)</span>
              </a>
              <Link
                href={
                  mode === "course"
                    ? "/request-tutor?source=courses-cta&programType=course"
                    : "/request-tutor?source=academic-cta&programType=tutoring"
                }
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-primary transition hover:bg-accent-light sm:flex-none"
              >
                <span>
                  {mode === "course" ? "Book Free Course Demo" : "Request Custom Subject"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ProgramModal
        program={resolvedSelectedProgram}
        categoryMeta={
          resolvedSelectedProgram
            ? categoryMetaMap.get(resolvedSelectedProgram.category)
            : undefined
        }
        shareBasePath={basePath}
        onClose={handleCloseProgram}
        onPrev={selectedProgramIndex >= 0 ? () => handleStepProgram(-1) : undefined}
        onNext={selectedProgramIndex >= 0 ? () => handleStepProgram(1) : undefined}
        currentIndex={selectedProgramIndex >= 0 ? selectedProgramIndex : undefined}
        totalCount={selectedProgramIndex >= 0 ? visiblePrograms.length : undefined}
        reviews={reviews}
        tutors={tutors}
      />
    </>
  );
}
