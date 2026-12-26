"use client";

interface CacheEntry<T> {
  data: T;
  fetchedAt: number;
}

const DEFAULT_TTL_MS = 60_000; // 60s fresh window across client-side route transitions
const memoryCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

export function getPublicCache<T>(key: string, ttlMs = DEFAULT_TTL_MS): T | null {
  if (typeof window === "undefined") {
    return null;
  }
  const entry = memoryCache.get(key);
  if (!entry) {
    return null;
  }
  if (Date.now() - entry.fetchedAt > ttlMs) {
    return null;
  }
  return entry.data as T;
}

export function peekPublicCache<T>(key: string): T | null {
  if (typeof window === "undefined") {
    return null;
  }
  const entry = memoryCache.get(key);
  return entry ? (entry.data as T) : null;
}

export function setPublicCache<T>(key: string, data: T) {
  if (typeof window === "undefined") {
    return;
  }
  memoryCache.set(key, { data, fetchedAt: Date.now() });
}

export function fetchWithPublicCache<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS
): Promise<T> {
  const fresh = getPublicCache<T>(key, ttlMs);
  if (fresh !== null) {
    return Promise.resolve(fresh);
  }

  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = loader()
    .then((data) => {
      setPublicCache(key, data);
      return data;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, promise);
  return promise;
}
