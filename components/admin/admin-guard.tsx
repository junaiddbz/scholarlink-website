"use client";

import { useCallback, useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { clientAuth } from "@/lib/firebase-client";
import {
  ADMIN_SESSION_EXPIRED_EVENT,
  signOutAdmin,
} from "@/lib/admin-client";
import {
  clearAllAdminPersistence,
  getVerifiedAdminSession,
  setVerifiedAdminSession,
  type AdminSessionInfo,
} from "@/lib/admin-persistence";
import { PORTAL_ROUTES } from "@/lib/portal-routes";

interface AdminGuardProps {
  children: React.ReactNode;
}

interface AdminMeResponse {
  ok: boolean;
  uid?: string;
  email?: string | null;
  expiresAt?: number;
}

const ME_REVALIDATE_INTERVAL_MS = 60_000; // Re-verify /api/admin/me at most once per 60s across sidebar clicks
let adminClientHydrated = false;

export function AdminGuard({ children }: AdminGuardProps) {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionInfo | null>(() =>
    adminClientHydrated ? getVerifiedAdminSession() : null
  );
  const [loading, setLoading] = useState<boolean>(() =>
    adminClientHydrated ? !getVerifiedAdminSession() : true
  );

  const expireAndRedirect = useCallback(
    async (markExpired: boolean) => {
      await signOutAdmin();
      setSession(null);
      setLoading(false);
      router.replace(
        markExpired
          ? `${PORTAL_ROUTES.adminLogin}?expired=1`
          : PORTAL_ROUTES.adminLogin
      );
    },
    [router]
  );

  // Clean up any legacy Firebase password user left in browser IndexedDB from earlier versions
  useEffect(() => {
    if (!clientAuth?.currentUser) {
      return;
    }
    const isPasswordUser = clientAuth.currentUser.providerData.some(
      (p) => p.providerId === "password"
    );
    if (isPasswordUser) {
      void signOut(clientAuth).catch(() => {});
    }
  }, []);

  // Verify HttpOnly session cookie with server on mount (throttled across rapid sidebar navigation)
  useEffect(() => {
    adminClientHydrated = true;
    const cached = getVerifiedAdminSession();
    if (
      cached &&
      typeof cached.verifiedAt === "number" &&
      Date.now() - cached.verifiedAt < ME_REVALIDATE_INTERVAL_MS &&
      Date.now() < cached.expiresAt
    ) {
      setSession(cached);
      setLoading(false);
      return;
    }

    if (cached && Date.now() < cached.expiresAt) {
      setSession(cached);
      setLoading(false);
    }

    let cancelled = false;

    const verify = async () => {
      try {
        const res = await fetch("/api/admin/me", {
          credentials: "same-origin",
          cache: "no-store",
        });

        if (!res.ok) {
          const hadSession = Boolean(getVerifiedAdminSession());
          clearAllAdminPersistence();
          if (!cancelled) {
            setSession(null);
            setLoading(false);
            router.replace(
              hadSession
                ? `${PORTAL_ROUTES.adminLogin}?expired=1`
                : PORTAL_ROUTES.adminLogin
            );
          }
          return;
        }

        const data = (await res.json()) as AdminMeResponse;
        if (!data.ok || !data.uid || typeof data.expiresAt !== "number") {
          clearAllAdminPersistence();
          if (!cancelled) {
            setSession(null);
            setLoading(false);
            router.replace(PORTAL_ROUTES.adminLogin);
          }
          return;
        }

        const nextSession: AdminSessionInfo = {
          uid: data.uid,
          email: data.email ?? null,
          expiresAt: data.expiresAt,
          verifiedAt: Date.now(),
        };
        setVerifiedAdminSession(nextSession);

        if (!cancelled) {
          setSession(nextSession);
          setLoading(false);
        }
      } catch {
        // Keep active session on transient offline blip if still within 3-hour window
        const cached = getVerifiedAdminSession();
        if (cached && !cancelled) {
          setSession(cached);
          setLoading(false);
          return;
        }
        if (!cancelled) {
          setSession(null);
          setLoading(false);
          router.replace(PORTAL_ROUTES.adminLogin);
        }
      }
    };

    void verify();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // Enforce exact 3-hour client auto-logout timer + tab wake check + 401 listener
  useEffect(() => {
    if (!session) {
      return;
    }

    const remainingMs = session.expiresAt - Date.now();
    if (remainingMs <= 0) {
      void expireAndRedirect(true);
      return;
    }

    const timerId = window.setTimeout(() => {
      void expireAndRedirect(true);
    }, remainingMs);

    const handleVisibility = () => {
      if (document.visibilityState === "visible" && Date.now() >= session.expiresAt) {
        void expireAndRedirect(true);
      }
    };

    const handleExpiredEvent = () => {
      void expireAndRedirect(true);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener(ADMIN_SESSION_EXPIRED_EVENT, handleExpiredEvent);

    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener(ADMIN_SESSION_EXPIRED_EVENT, handleExpiredEvent);
    };
  }, [expireAndRedirect, session]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-600 shadow-sm dark:border-white/10 dark:bg-[#111115] dark:text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          <span>Verifying admin session...</span>
        </div>
      </main>
    );
  }

  if (!session) {
    return null;
  }

  return <>{children}</>;
}
