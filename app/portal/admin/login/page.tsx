"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import {
  inMemoryPersistence,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminTopbar } from "@/components/admin/admin-topbar";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { clientAuth, isFirebaseClientConfigured } from "@/lib/firebase-client";
import { signInWithGooglePopup } from "@/lib/firebase-google-auth";
import {
  getLastAdminRoute,
  setVerifiedAdminSession,
} from "@/lib/admin-persistence";
import { PORTAL_ROUTES } from "@/lib/portal-routes";

interface SessionResponse {
  ok: boolean;
  uid?: string;
  email?: string | null;
  expiresAt?: number;
  error?: string;
}

function AdminLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isExpiredRedirect = searchParams.get("expired") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [resetNotice, setResetNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  // If a valid HttpOnly session cookie is already active in this browser session, resume directly
  useEffect(() => {
    let cancelled = false;

    const checkExistingSession = async () => {
      try {
        const res = await fetch("/api/admin/me", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!res.ok || cancelled) {
          return;
        }
        const data = (await res.json()) as SessionResponse;
        if (data.ok && data.uid && typeof data.expiresAt === "number" && !cancelled) {
          setVerifiedAdminSession({
            uid: data.uid,
            email: data.email ?? null,
            expiresAt: data.expiresAt,
          });
          router.replace(getLastAdminRoute() || PORTAL_ROUTES.admin);
        }
      } catch {
        // Stay on login screen
      }
    };

    void checkExistingSession();

    // Clear any legacy password user stored in browser IndexedDB
    if (clientAuth?.currentUser) {
      const isPasswordUser = clientAuth.currentUser.providerData.some(
        (p) => p.providerId === "password"
      );
      if (isPasswordUser) {
        void signOut(clientAuth).catch(() => {});
      }
    }

    return () => {
      cancelled = true;
    };
  }, [router]);

  const exchangeTokenForAdminSession = async (
    idToken: string,
    attemptedEmail?: string | null
  ) => {
    const sessionRes = await fetch("/api/admin/session", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });

    const sessionBody = (await sessionRes.json().catch(() => null)) as
      | SessionResponse
      | null;

    if (
      !sessionRes.ok ||
      !sessionBody?.ok ||
      !sessionBody.uid ||
      typeof sessionBody.expiresAt !== "number"
    ) {
      throw new Error(
        sessionBody?.error ||
          `${attemptedEmail || "This account"} is not in ADMIN_EMAILS. Add it to your environment config and restart/redeploy.`
      );
    }

    setVerifiedAdminSession({
      uid: sessionBody.uid,
      email: sessionBody.email ?? null,
      expiresAt: sessionBody.expiresAt,
    });

    window.location.assign(getLastAdminRoute() || PORTAL_ROUTES.admin);
  };

  const handleGoogleAdminSignIn = async () => {
    setError("");
    setResetNotice("");

    if (!clientAuth) {
      setError("Firebase credentials are not configured in this local environment (.env.local).");
      return;
    }

    setGoogleSubmitting(true);
    try {
      // Keep admin Firebase auth strictly in memory — never persist admin tokens to IndexedDB
      await setPersistence(clientAuth, inMemoryPersistence);
      const result = await signInWithGooglePopup();

      if (result.cancelled) {
        return;
      }
      if (result.error || !result.user) {
        throw new Error(result.error || "Could not sign in with Google.");
      }

      const idToken = await result.user.getIdToken(true);
      const signedInEmail = result.user.email;

      // Clear in-memory Firebase auth immediately after obtaining token
      await signOut(clientAuth).catch(() => {});

      await exchangeTokenForAdminSession(idToken, signedInEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google admin sign-in failed.");
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setResetNotice("");

    if (!clientAuth) {
      setError("Firebase credentials are not configured in this local environment (.env.local).");
      return;
    }

    setSubmitting(true);

    try {
      // Keep Firebase client auth strictly in memory — never persist admin tokens to localStorage/IndexedDB
      await setPersistence(clientAuth, inMemoryPersistence);

      const credential = await signInWithEmailAndPassword(
        clientAuth,
        email.trim(),
        password
      );
      const idToken = await credential.user.getIdToken(true);

      // Immediately clear Firebase client memory auth now that we have the ID token
      await signOut(clientAuth).catch(() => {});

      await exchangeTokenForAdminSession(idToken, email.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setError("");
    setResetNotice("");

    if (!clientAuth) {
      setError("Firebase credentials are not configured in this environment.");
      return;
    }

    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setError("Enter your admin email address first, then click Forgot password.");
      return;
    }

    setSendingReset(true);
    try {
      await sendPasswordResetEmail(clientAuth, trimmed);
      setResetNotice(
        `If an email/password admin account exists for ${trimmed}, a password reset link has been sent. Check your inbox or spam folder.`
      );
    } catch (err) {
      const code =
        typeof err === "object" && err && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      if (code === "auth/user-not-found") {
        // Return the same neutral message to avoid account enumeration
        setResetNotice(
          `If an email/password admin account exists for ${trimmed}, a password reset link has been sent. Check your inbox or spam folder.`
        );
      } else if (code === "auth/too-many-requests") {
        setError("Too many reset requests. Please wait a few minutes and try again.");
      } else {
        setError(err instanceof Error ? err.message : "Could not send reset email.");
      }
    } finally {
      setSendingReset(false);
    }
  };

  const busy = submitting || googleSubmitting;

  return (
    <main className="min-h-screen bg-[#f4f7fb] pb-10 pt-24 text-slate-900 dark:bg-[#0b0a08] dark:text-[#f7f4ee] sm:pt-28">
      <div className="mx-auto w-full max-w-md px-4">
        <section className="home-panel rounded-3xl p-6 sm:p-8">
          <AdminTopbar
            title="Sign In"
            subtitle="Admin Access"
            backHref="/"
            backLabel="Back to Site"
          />

          {isExpiredRedirect && !error ? (
            <div className="mt-5 rounded-xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs font-semibold leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              Your 3-hour admin session expired. Please sign in again to continue.
            </div>
          ) : null}

          {!isFirebaseClientConfigured ? (
            <div className="mt-5 rounded-xl border border-amber-300/60 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <p className="font-bold">Local Firebase credentials not set</p>
              <p className="mt-1">
                Add your Firebase keys to <code className="font-mono">.env.local</code> (listed in{" "}
                <code className="font-mono">README.md</code>) and restart the dev server to sign in locally.
              </p>
            </div>
          ) : null}

          {/* Primary Google Sign-In for allowlisted ADMIN_EMAILS */}
          <div className="mt-6 space-y-2">
            <GoogleSignInButton
              loading={googleSubmitting}
              disabled={!isFirebaseClientConfigured || busy}
              label="Continue with Google"
              onClick={() => void handleGoogleAdminSignIn()}
              className="w-full"
            />
            <p className="text-center text-[11px] text-slate-500 dark:text-stone-400">
              Sign in with any allowlisted Google admin email.
            </p>
          </div>

          {/* Subtle Divider */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200 dark:bg-amber-100/10" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-stone-500">
              or email &amp; password
            </span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-amber-100/10" />
          </div>

          <form className="space-y-3.5" onSubmit={onSubmit}>
            <input
              className="form-field w-full"
              type="email"
              placeholder="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              disabled={!isFirebaseClientConfigured || busy}
              required
            />
            <div className="space-y-1.5">
              <input
                className="form-field w-full"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={!isFirebaseClientConfigured || busy}
                required
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!isFirebaseClientConfigured || sendingReset || busy}
                  onClick={() => void handleForgotPassword()}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-primary transition hover:text-primary-light disabled:opacity-50 dark:text-accent dark:hover:text-accent-light"
                >
                  {sendingReset ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : null}
                  <span>{sendingReset ? "Sending reset link..." : "Forgot password?"}</span>
                </button>
              </div>
            </div>

            {resetNotice ? (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-300/70 bg-emerald-50 p-3 text-xs font-semibold leading-relaxed text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{resetNotice}</span>
              </div>
            ) : null}

            {error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="w-full rounded-full bg-primary px-4 py-2.5 text-sm font-black text-white transition hover:bg-primary-light disabled:opacity-60 dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
              disabled={busy || !isFirebaseClientConfigured}
            >
              {submitting ? "Signing in..." : "Sign In with Email"}
            </button>

            <p className="text-center text-[11px] text-slate-500 dark:text-stone-400">
              Admin sessions stay active for up to 3 hours and end when you sign out or close the browser.
            </p>
          </form>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4 text-xs dark:border-amber-100/10">
            <Link
              href={PORTAL_ROUTES.hub}
              className="inline-flex items-center gap-1 font-semibold text-slate-500 transition hover:text-primary dark:text-stone-400 dark:hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Portals</span>
            </Link>
            <Link
              href={PORTAL_ROUTES.tutor}
              className="inline-flex items-center gap-1 font-semibold text-primary transition hover:text-primary-light dark:text-accent dark:hover:text-accent-light"
            >
              <span>Tutor Portal</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <AdminLoginContent />
    </Suspense>
  );
}
