"use client";

import { signOut } from "firebase/auth";
import { clientAuth } from "@/lib/firebase-client";
import {
  clearAllAdminPersistence,
  setVerifiedAdminSession,
} from "@/lib/admin-persistence";

export const ADMIN_SESSION_EXPIRED_EVENT = "admin-session-expired";

export async function adminFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 401) {
    setVerifiedAdminSession(null);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(ADMIN_SESSION_EXPIRED_EVENT));
    }
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Admin session expired. Please sign in again.");
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed with status ${response.status}.`);
  }

  return response.json() as Promise<T>;
}

/**
 * Fully terminates the admin session: revokes & clears the HttpOnly session cookie,
 * clears any legacy Firebase client auth state, and wipes all admin storage/caches.
 */
export async function signOutAdmin() {
  clearAllAdminPersistence();

  try {
    await fetch("/api/admin/session", {
      method: "DELETE",
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    // Still proceed with local cleanup
  }

  if (clientAuth?.currentUser) {
    try {
      await signOut(clientAuth);
    } catch {
      // Ignore client sign-out error
    }
  }
}
