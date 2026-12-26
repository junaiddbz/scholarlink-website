"use client";

import { useEffect, useState } from "react";
import {
  normalizeToken,
  PROGRAM_CATEGORIES,
  PROGRAMS,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import {
  fetchWithPublicCache,
  getPublicCache,
  peekPublicCache,
  setPublicCache,
} from "@/hooks/public-data-cache";

interface ApiResponse<T> {
  data: T;
}

interface CatalogSnapshot {
  categories: ProgramCategoryMeta[];
  programs: Program[];
}

export interface InitialCatalogData {
  categories?: ProgramCategoryMeta[];
  programs?: Program[];
}

const CATALOG_CACHE_KEY = "public:catalog";

const canonicalCategoryIds = new Set(PROGRAM_CATEGORIES.map((item) => item.id));

const canonicalExactTitleMap = new Map(
  PROGRAM_CATEGORIES.map((item) => [normalizeToken(item.title), item.id])
);

function resolveCanonicalCategoryId(rawId?: string | null, rawTitle?: string | null) {
  const idToken = normalizeToken(rawId);
  if (canonicalCategoryIds.has(idToken)) {
    return idToken;
  }

  const titleToken = normalizeToken(rawTitle);
  const exactTitleMatch = canonicalExactTitleMap.get(titleToken);
  if (exactTitleMatch) {
    return exactTitleMatch;
  }

  return null;
}

function normalizeFetchedCategories(items: ProgramCategoryMeta[]) {
  const consumedCanonicalIds = new Set<string>();
  const rawToNormalizedId = new Map<string, string>();

  const normalized = items.map((item) => {
    const canonicalId = resolveCanonicalCategoryId(item.id, item.title);
    const normalizedId =
      canonicalId && !consumedCanonicalIds.has(canonicalId) ? canonicalId : item.id;

    if (canonicalId && normalizedId === canonicalId) {
      consumedCanonicalIds.add(canonicalId);
    }

    rawToNormalizedId.set(item.id, normalizedId);

    return {
      ...item,
      id: normalizedId,
    };
  });

  return {
    categories: normalized,
    rawToNormalizedId,
  };
}

function normalizeFetchedPrograms(
  items: Program[],
  rawToNormalizedId: Map<string, string>
) {
  return items.map((item) => {
    const mappedFromCategoryLookup = rawToNormalizedId.get(item.category);
    if (mappedFromCategoryLookup) {
      return { ...item, category: mappedFromCategoryLookup };
    }

    const mappedCanonical = resolveCanonicalCategoryId(item.category, item.category);
    return {
      ...item,
      category: mappedCanonical ?? item.category,
    };
  });
}

const categoryOrderById = new Map(
  PROGRAM_CATEGORIES.map((item, index) => [normalizeToken(item.id), index])
);
const categoryOrderByTitle = new Map(
  PROGRAM_CATEGORIES.map((item, index) => [normalizeToken(item.title), index])
);

const programOrderById = new Map(
  PROGRAMS.map((item, index) => [normalizeToken(item.id), index])
);
const programOrderByTitle = new Map(
  PROGRAMS.map((item, index) => [normalizeToken(item.title), index])
);

function rankCategory(item: ProgramCategoryMeta) {
  if (typeof item.sortOrder === "number" && Number.isFinite(item.sortOrder)) {
    return item.sortOrder;
  }

  const idRank = categoryOrderById.get(normalizeToken(item.id));
  if (typeof idRank === "number") {
    return idRank + 100;
  }

  const titleRank = categoryOrderByTitle.get(normalizeToken(item.title));
  if (typeof titleRank === "number") {
    return titleRank + 100;
  }

  return Number.MAX_SAFE_INTEGER;
}

function rankProgram(item: Program) {
  if (typeof item.sortOrder === "number" && Number.isFinite(item.sortOrder)) {
    return item.sortOrder;
  }

  const idRank = programOrderById.get(normalizeToken(item.id));
  if (typeof idRank === "number") {
    return idRank + 1000;
  }

  const titleRank = programOrderByTitle.get(normalizeToken(item.title));
  if (typeof titleRank === "number") {
    return titleRank + 1000;
  }

  return Number.MAX_SAFE_INTEGER;
}

export function sortCategoriesForDisplay(items: ProgramCategoryMeta[]) {
  return [...items].sort((a, b) => {
    const rankDiff = rankCategory(a) - rankCategory(b);
    if (rankDiff !== 0) {
      return rankDiff;
    }

    const titleDiff = a.title.localeCompare(b.title);
    if (titleDiff !== 0) {
      return titleDiff;
    }

    return a.id.localeCompare(b.id);
  });
}

export function sortProgramsForDisplay(items: Program[]) {
  return [...items].sort((a, b) => {
    const rankDiff = rankProgram(a) - rankProgram(b);
    if (rankDiff !== 0) {
      return rankDiff;
    }

    const titleDiff = a.title.localeCompare(b.title);
    if (titleDiff !== 0) {
      return titleDiff;
    }

    return a.id.localeCompare(b.id);
  });
}

export function buildNormalizedCatalogSnapshot(
  rawCategories: ProgramCategoryMeta[],
  rawPrograms: Program[]
): CatalogSnapshot {
  const normalizedCategories = normalizeFetchedCategories(rawCategories);
  const sortedCategories = sortCategoriesForDisplay(normalizedCategories.categories);
  const normalizedPrograms = normalizeFetchedPrograms(
    rawPrograms,
    normalizedCategories.rawToNormalizedId
  );
  return {
    categories: sortedCategories,
    programs: sortProgramsForDisplay(normalizedPrograms),
  };
}

export function useCatalogData(initialData?: InitialCatalogData) {
  const hasServerInitial = Boolean(
    initialData?.categories?.length && initialData?.programs?.length
  );

  const [snapshot, setSnapshot] = useState<CatalogSnapshot>(() => {
    if (hasServerInitial && initialData?.categories && initialData?.programs) {
      return buildNormalizedCatalogSnapshot(
        initialData.categories,
        initialData.programs
      );
    }
    const cached = peekPublicCache<CatalogSnapshot>(CATALOG_CACHE_KEY);
    if (cached) {
      return cached;
    }
    return {
      categories: sortCategoriesForDisplay(PROGRAM_CATEGORIES),
      programs: sortProgramsForDisplay(PROGRAMS),
    };
  });

  const [loading, setLoading] = useState<boolean>(() => {
    if (hasServerInitial) return false;
    return !peekPublicCache<CatalogSnapshot>(CATALOG_CACHE_KEY);
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (hasServerInitial && initialData?.categories && initialData?.programs) {
      const normalized = buildNormalizedCatalogSnapshot(
        initialData.categories,
        initialData.programs
      );
      setPublicCache(CATALOG_CACHE_KEY, normalized);
      return;
    }

    const fresh = getPublicCache<CatalogSnapshot>(CATALOG_CACHE_KEY);
    if (fresh) {
      setSnapshot(fresh);
      setLoading(false);
      return;
    }

    let isMounted = true;

    const load = async () => {
      try {
        const next = await fetchWithPublicCache<CatalogSnapshot>(
          CATALOG_CACHE_KEY,
          async () => {
            const [categoriesResponse, programsResponse] = await Promise.all([
              fetch("/api/categories"),
              fetch("/api/programs"),
            ]);
            const categoriesJson =
              (await categoriesResponse.json()) as ApiResponse<ProgramCategoryMeta[]>;
            const programsJson =
              (await programsResponse.json()) as ApiResponse<Program[]>;

            const rawCats = Array.isArray(categoriesJson.data)
              ? categoriesJson.data
              : PROGRAM_CATEGORIES;
            const rawProgs = Array.isArray(programsJson.data)
              ? programsJson.data
              : PROGRAMS;

            return buildNormalizedCatalogSnapshot(rawCats, rawProgs);
          }
        );

        if (isMounted) {
          setSnapshot(next);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Failed to load catalog data.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [hasServerInitial, initialData?.categories, initialData?.programs]);

  return {
    categories: snapshot.categories,
    programs: snapshot.programs,
    loading,
    error,
  };
}
