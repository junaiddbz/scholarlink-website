import { normalizeToken, type ProgramType } from "@/lib/programs";

export const ALL_CATEGORIES_ID = "__all__";

export type PillarFilter = "all" | ProgramType;
export type LevelFilterId = "all" | "beginner" | "intermediate" | "advanced";
export type CurriculumFilterId =
  | "all"
  | "o-level"
  | "igcse-gcse"
  | "a-level"
  | "ib"
  | "school"
  | "college";

export const LEVEL_FILTERS: Array<{ id: LevelFilterId; label: string }> = [
  { id: "all", label: "All" },
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
];

export const CURRICULUM_FILTERS: Array<{
  id: CurriculumFilterId;
  label: string;
  shortLabel: string;
}> = [
  { id: "all", label: "All Boards & Levels", shortLabel: "All" },
  { id: "o-level", label: "O-Level", shortLabel: "O-Level" },
  { id: "igcse-gcse", label: "IGCSE / GCSE", shortLabel: "IGCSE / GCSE" },
  { id: "a-level", label: "A-Level", shortLabel: "A-Level" },
  { id: "ib", label: "IB", shortLabel: "IB" },
  { id: "school", label: "School (Grades 1–12)", shortLabel: "School" },
  { id: "college", label: "College / University", shortLabel: "College" },
];

function matchesTokenWithAliases(titleToken: string, requestedToken: string) {
  if (!requestedToken) {
    return false;
  }

  if (titleToken.includes(requestedToken)) {
    return true;
  }

  if (requestedToken === "academic") {
    return titleToken.includes("academic") || titleToken.includes("tutoring");
  }

  if (requestedToken === "language") {
    return titleToken.includes("language") || titleToken.includes("ielts");
  }

  if (requestedToken === "quran") {
    return titleToken.includes("quran") || titleToken.includes("quraan");
  }

  if (requestedToken === "computer") {
    return (
      titleToken.includes("computer") ||
      titleToken.includes("programming") ||
      titleToken.includes("it")
    );
  }

  if (requestedToken === "media") {
    return (
      titleToken.includes("media") ||
      titleToken.includes("video") ||
      titleToken.includes("photo") ||
      titleToken.includes("design") ||
      titleToken.includes("editing")
    );
  }

  return false;
}

export function resolveCategoryFromQuery(
  requestedCategory: string | null,
  categoryIds: Array<{ id: string; title: string }>,
  fallbackCategory: string
) {
  const requestedToken = normalizeToken(requestedCategory);
  if (!requestedToken) {
    return fallbackCategory;
  }

  const exactIdMatch = categoryIds.find(
    (category) => normalizeToken(category.id) === requestedToken
  );
  if (exactIdMatch) {
    return exactIdMatch.id;
  }

  const exactTitleMatch = categoryIds.find(
    (category) => normalizeToken(category.title) === requestedToken
  );
  if (exactTitleMatch) {
    return exactTitleMatch.id;
  }

  const aliasedMatch = categoryIds.find((category) =>
    matchesTokenWithAliases(normalizeToken(category.title), requestedToken)
  );

  return aliasedMatch?.id ?? fallbackCategory;
}

export function parsePillarParam(raw?: string | null): PillarFilter {
  const val = (raw ?? "").toLowerCase().trim();
  if (val === "tutoring") return "tutoring";
  if (val === "course" || val === "courses") return "course";
  return "all";
}

export function matchesLevelFilter(level: string, filter: LevelFilterId): boolean {
  if (filter === "all") {
    return true;
  }
  const normalized = level.toLowerCase();
  if (filter === "beginner") {
    return normalized.includes("beginner") || normalized.includes("all");
  }
  if (filter === "intermediate") {
    return normalized.includes("intermediate") || normalized.includes("all");
  }
  if (filter === "advanced") {
    return normalized.includes("advanced") || normalized.includes("all");
  }
  return true;
}

export function matchesCurriculumFilter(
  curricula: string[],
  filter: CurriculumFilterId
): boolean {
  if (filter === "all") {
    return true;
  }
  const joined = curricula.join(" ").toLowerCase();
  if (!joined || joined.includes("all boards") || joined.includes("all levels")) {
    return true;
  }
  if (filter === "o-level") {
    return joined.includes("o-level") || joined.includes("o level");
  }
  if (filter === "igcse-gcse") {
    return joined.includes("igcse") || joined.includes("gcse");
  }
  if (filter === "a-level") {
    return joined.includes("a-level") || joined.includes("a level");
  }
  if (filter === "ib") {
    return /\bib\b/.test(joined);
  }
  if (filter === "school") {
    return (
      joined.includes("school") ||
      joined.includes("grade") ||
      joined.includes("american") ||
      joined.includes("british") ||
      joined.includes("gcc")
    );
  }
  if (filter === "college") {
    return (
      joined.includes("college") ||
      joined.includes("university") ||
      joined.includes("undergrad") ||
      joined.includes("ap")
    );
  }
  return true;
}
