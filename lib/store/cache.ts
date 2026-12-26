import { revalidatePath } from "next/cache";

const readCacheTtlMs = Number(process.env.CATALOG_READ_CACHE_TTL_MS ?? "60000");
const readCacheStaleTtlMs = Number(
  process.env.CATALOG_READ_STALE_TTL_MS ?? "300000"
);
const fallbackMode = (process.env.CATALOG_FALLBACK_MODE ?? "bootstrap-only").toLowerCase();

const COLLECTION_PUBLIC_ROUTES: Record<string, string[]> = {
  courses: ["/", "/academic-tutoring", "/courses", "/request-tutor"],
  categories: ["/", "/academic-tutoring", "/courses", "/request-tutor"],
  reviews: ["/", "/reviews", "/academic-tutoring", "/courses"],
  faculty: ["/", "/tutors", "/academic-tutoring", "/courses"],
  announcements: ["/"],
  app_settings: ["/become-a-tutor"],
};

function revalidatePublicRoutesForCollection(collectionName: string) {
  const routes = COLLECTION_PUBLIC_ROUTES[collectionName];
  if (!routes) {
    return;
  }
  for (const route of routes) {
    try {
      revalidatePath(route);
    } catch {
      // Safe no-op outside Next.js request lifecycle (e.g., CLI seed scripts)
    }
  }
}

type CachedRead = {
  value: unknown;
  freshUntil: number;
  staleUntil: number;
};

type GlobalCatalogCacheStore = {
  readCache: Map<string, CachedRead>;
  inFlightReads: Map<string, Promise<unknown>>;
};

const globalStoreKey = "__scholarlink_catalog_read_cache_v2__";
const globalObj = globalThis as typeof globalThis & {
  [globalStoreKey]?: GlobalCatalogCacheStore;
};

/**
 * Anchored on globalThis so every Next.js route bundle (/, /courses, /tutors,
 * /reviews, /api/*) shares ONE warm in-memory cache and Admin mutations
 * invalidate all routes immediately in the same process.
 */
const cacheStore: GlobalCatalogCacheStore =
  globalObj[globalStoreKey] ??
  (globalObj[globalStoreKey] = {
    readCache: new Map<string, CachedRead>(),
    inFlightReads: new Map<string, Promise<unknown>>(),
  });

const { readCache, inFlightReads } = cacheStore;

function isCacheEnabled() {
  return Number.isFinite(readCacheTtlMs) && readCacheTtlMs > 0;
}

function shouldUseFallback() {
  return fallbackMode !== "off";
}

function setCached<T>(cacheKey: string, value: T) {
  if (!isCacheEnabled()) {
    return;
  }

  const now = Date.now();
  const staleWindow =
    Number.isFinite(readCacheStaleTtlMs) && readCacheStaleTtlMs > readCacheTtlMs
      ? readCacheStaleTtlMs
      : readCacheTtlMs * 5;

  readCache.set(cacheKey, {
    value,
    freshUntil: now + readCacheTtlMs,
    staleUntil: now + staleWindow,
  });
}

function triggerRead<T>(cacheKey: string, loader: () => Promise<T>): Promise<T> {
  const inFlight = inFlightReads.get(cacheKey);
  if (inFlight) {
    return inFlight as Promise<T>;
  }

  const promise = loader()
    .then((value) => {
      setCached(cacheKey, value);
      return value;
    })
    .finally(() => {
      inFlightReads.delete(cacheKey);
    });

  inFlightReads.set(cacheKey, promise as Promise<unknown>);
  return promise;
}

export async function loadWithCache<T>(
  cacheKey: string,
  loader: () => Promise<T>
): Promise<T> {
  if (isCacheEnabled()) {
    const entry = readCache.get(cacheKey);
    if (entry) {
      const now = Date.now();
      if (now <= entry.freshUntil) {
        return entry.value as T;
      }

      if (now <= entry.staleUntil) {
        // Stale-while-revalidate: serve immediately (0ms) and refresh silently in background
        void triggerRead(cacheKey, loader).catch(() => {
          // Keep existing stale entry available if background refresh fails transiently
        });
        return entry.value as T;
      }

      readCache.delete(cacheKey);
    }
  }

  return triggerRead(cacheKey, loader);
}

export function invalidateCollectionCache(collectionName: string) {
  const prefix = `${collectionName}:`;

  for (const key of Array.from(readCache.keys())) {
    if (key.startsWith(prefix)) {
      readCache.delete(key);
    }
  }

  for (const key of Array.from(inFlightReads.keys())) {
    if (key.startsWith(prefix)) {
      inFlightReads.delete(key);
    }
  }

  revalidatePublicRoutesForCollection(collectionName);
}

export function fallbackOnEmptyCollection<T>(items: T[]): T[] {
  return shouldUseFallback() ? items : [];
}

export function nowIso() {
  return new Date().toISOString();
}

export function withAuditFields<
  T extends { createdAt?: string; updatedAt?: string; updatedBy?: string | null },
>(data: T, actorEmail?: string) {
  const timestamp = nowIso();
  return {
    ...data,
    createdAt: data.createdAt ?? timestamp,
    updatedAt: timestamp,
    updatedBy: actorEmail ?? null,
  };
}
