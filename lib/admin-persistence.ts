"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAdminStudioPath } from "@/lib/portal-routes";

const STORAGE_PREFIX = "sl_admin_v1:";
const CACHE_PREFIX = "sl_admin_cache_v1:";
const LAST_ROUTE_KEY = `${CACHE_PREFIX}last_route`;
const VERIFIED_SESSION_KEY = `${CACHE_PREFIX}verified_session`;

export interface AdminSessionInfo {
  uid: string;
  email: string | null;
  expiresAt: number;
  verifiedAt?: number;
}

export function readAdminStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeAdminStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function removeAdminStorage(key: string) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
  } catch {
    // Ignore
  }
}

export function readAdminCache<T>(key: string, maxAgeMs = 120_000): T | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { savedAt: number; data: T };
    if (!parsed || typeof parsed.savedAt !== "number") {
      return null;
    }
    if (Date.now() - parsed.savedAt > maxAgeMs) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeAdminCache<T>(key: string, data: T) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(
      `${CACHE_PREFIX}${key}`,
      JSON.stringify({ savedAt: Date.now(), data })
    );
  } catch {
    // Ignore
  }
}

export function saveLastAdminRoute(pathname: string) {
  if (typeof window === "undefined") {
    return;
  }
  if (!isAdminStudioPath(pathname)) {
    return;
  }
  try {
    window.sessionStorage.setItem(LAST_ROUTE_KEY, pathname);
  } catch {
    // Ignore
  }
}

export function getLastAdminRoute(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const saved = window.sessionStorage.getItem(LAST_ROUTE_KEY);
    if (isAdminStudioPath(saved)) {
      return saved;
    }
    return null;
  } catch {
    return null;
  }
}

export function getVerifiedAdminSession(): AdminSessionInfo | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(VERIFIED_SESSION_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<AdminSessionInfo>;
    if (
      !parsed ||
      typeof parsed.uid !== "string" ||
      typeof parsed.expiresAt !== "number"
    ) {
      return null;
    }
    if (Date.now() >= parsed.expiresAt) {
      window.sessionStorage.removeItem(VERIFIED_SESSION_KEY);
      return null;
    }
    return {
      uid: parsed.uid,
      email: typeof parsed.email === "string" ? parsed.email : null,
      expiresAt: parsed.expiresAt,
      verifiedAt: typeof parsed.verifiedAt === "number" ? parsed.verifiedAt : undefined,
    };
  } catch {
    return null;
  }
}

export function setVerifiedAdminSession(session: AdminSessionInfo | null) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (session && Date.now() < session.expiresAt) {
      window.sessionStorage.setItem(
        VERIFIED_SESSION_KEY,
        JSON.stringify({
          ...session,
          verifiedAt: session.verifiedAt ?? Date.now(),
        })
      );
    } else {
      window.sessionStorage.removeItem(VERIFIED_SESSION_KEY);
    }
  } catch {
    // Ignore
  }
}

function purgePrefixedKeys(storage: Storage) {
  const keysToRemove: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (
      key &&
      (key.startsWith(STORAGE_PREFIX) || key.startsWith(CACHE_PREFIX))
    ) {
      keysToRemove.push(key);
    }
  }
  for (const key of keysToRemove) {
    storage.removeItem(key);
  }
}

/**
 * Completely clears all persisted admin state (session info, cached lists,
 * filters, drafts, and last route) from both localStorage and sessionStorage.
 */
export function clearAllAdminPersistence() {
  if (typeof window === "undefined") {
    return;
  }
  try {
    purgePrefixedKeys(window.sessionStorage);
  } catch {
    // Ignore
  }
  try {
    purgePrefixedKeys(window.localStorage);
  } catch {
    // Ignore
  }
}

/**
 * Persists lightweight UI state (active filter tab, search query, etc.) across
 * page reloads and mobile backgrounding.
 */
export function usePersistedState<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setValue(readAdminStorage<T>(key, initialValue));
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    writeAdminStorage(key, value);
  }, [hydrated, key, value]);

  return [value, setValue, hydrated] as const;
}

/**
 * Auto-saves unsaved admin form drafts to localStorage so mobile tab reloads
 * never lose work in progress.
 */
export function useAdminDraft<T>(draftKey: string, initialValue: T) {
  const [draft, setDraftState] = useState<T>(initialValue);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const initialRef = useRef(initialValue);

  useEffect(() => {
    const saved = readAdminStorage<{ data: T } | null>(`draft:${draftKey}`, null);
    if (saved && saved.data !== undefined) {
      setDraftState(saved.data);
      setRestoredFromDraft(true);
    }
    setHydrated(true);
  }, [draftKey]);

  const setDraft = useCallback(
    (updater: T | ((prev: T) => T)) => {
      setDraftState((prev) => {
        const next =
          typeof updater === "function" ? (updater as (p: T) => T)(prev) : updater;
        writeAdminStorage(`draft:${draftKey}`, { data: next, savedAt: Date.now() });
        return next;
      });
    },
    [draftKey]
  );

  const loadRecord = useCallback(
    (record: T) => {
      setDraftState(record);
      setRestoredFromDraft(false);
      writeAdminStorage(`draft:${draftKey}`, { data: record, savedAt: Date.now() });
    },
    [draftKey]
  );

  const clearDraft = useCallback(
    (resetTo?: T) => {
      removeAdminStorage(`draft:${draftKey}`);
      setDraftState(resetTo !== undefined ? resetTo : initialRef.current);
      setRestoredFromDraft(false);
    },
    [draftKey]
  );

  return {
    draft,
    setDraft,
    loadRecord,
    clearDraft,
    restoredFromDraft,
    hydrated,
  };
}
