"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { ArrowRight, GraduationCap, ShieldCheck } from "lucide-react";
import {
  getLastAdminRoute,
  setVerifiedAdminSession,
} from "@/lib/admin-persistence";
import { clientAuth, isFirebaseClientConfigured } from "@/lib/firebase-client";
import { PORTAL_ROUTES } from "@/lib/portal-routes";
import { cn } from "@/lib/utils";

interface AdminSessionState {
  active: boolean;
  email: string | null;
  resumeHref: string;
}

interface TutorSessionState {
  active: boolean;
  email: string | null;
  name: string | null;
}

export function PortalHub() {
  const [adminSession, setAdminSession] = useState<AdminSessionState>({
    active: false,
    email: null,
    resumeHref: PORTAL_ROUTES.admin,
  });

  const [tutorSession, setTutorSession] = useState<TutorSessionState>({
    active: false,
    email: null,
    name: null,
  });

  // Check active Admin session cookie
  useEffect(() => {
    let cancelled = false;

    const checkAdminSession = async () => {
      try {
        const res = await fetch("/api/admin/me", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!res.ok || cancelled) {
          return;
        }
        const body = (await res.json().catch(() => null)) as {
          ok?: boolean;
          uid?: string;
          email?: string | null;
          expiresAt?: number;
        } | null;

        if (
          body?.ok &&
          body.uid &&
          typeof body.expiresAt === "number" &&
          !cancelled
        ) {
          setVerifiedAdminSession({
            uid: body.uid,
            email: body.email ?? null,
            expiresAt: body.expiresAt,
          });
          setAdminSession({
            active: true,
            email: body.email ?? null,
            resumeHref: getLastAdminRoute() || PORTAL_ROUTES.admin,
          });
        }
      } catch {
        // Keep default signed-out state
      }
    };

    void checkAdminSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // Check active Tutor Google session
  useEffect(() => {
    if (!isFirebaseClientConfigured || !clientAuth) {
      return;
    }

    let cancelled = false;

    const unsubscribe = onAuthStateChanged(clientAuth, async (user) => {
      const isGoogleProvider = Boolean(
        user?.providerData?.some((p) => p.providerId === "google.com")
      );

      if (!user || !isGoogleProvider) {
        if (!cancelled) {
          setTutorSession({ active: false, email: null, name: null });
        }
        return;
      }

      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/tutor-portal", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (!res.ok || cancelled) {
          if (!cancelled) {
            setTutorSession({ active: false, email: null, name: null });
          }
          return;
        }
        const json = (await res.json().catch(() => null)) as {
          registered?: boolean;
          email?: string;
          tutor?: { name?: string | null };
        } | null;

        if (json?.registered && !cancelled) {
          setTutorSession({
            active: true,
            email: json.email || user.email || null,
            name: json.tutor?.name?.trim() || null,
          });
        } else if (!cancelled) {
          setTutorSession({ active: false, email: null, name: null });
        }
      } catch {
        if (!cancelled) {
          setTutorSession({ active: false, email: null, name: null });
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const portals = [
    {
      id: "tutor",
      title: "Tutor Portal",
      description: "Manage your profile, CV & availability.",
      href: PORTAL_ROUTES.tutor,
      icon: GraduationCap,
      active: tutorSession.active,
      identity: tutorSession.email,
      ctaLabel: tutorSession.active ? "Continue to Portal" : "Sign In",
    },
    {
      id: "admin",
      title: "Admin Portal",
      description: "Requests, reviews, programs & tutors.",
      href: adminSession.active
        ? adminSession.resumeHref
        : PORTAL_ROUTES.adminLogin,
      icon: ShieldCheck,
      active: adminSession.active,
      identity: adminSession.email,
      ctaLabel: adminSession.active ? "Continue to Studio" : "Sign In",
    },
  ];

  return (
    <section className="mx-auto max-w-2xl px-4 pb-20 pt-28 sm:px-6 sm:pb-28 sm:pt-36">
      {/* Minimal Header */}
      <div className="mb-7 text-center sm:mb-9">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
          Scholarlink Portal
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-primary dark:text-white sm:text-4xl">
          Select a Portal
        </h1>
      </div>

      {/* Unified 2-Card Gateway (Identical Surface Palette & Visual Weight) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {portals.map((portal) => {
          const Icon = portal.icon;
          return (
            <Link
              key={portal.id}
              href={portal.href}
              className={cn(
                "group flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-[0_14px_34px_-24px_rgba(0,40,85,0.25)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_42px_-24px_rgba(0,40,85,0.32)] dark:bg-[#111115] dark:shadow-none",
                portal.active
                  ? "border-emerald-400/75 ring-1 ring-emerald-500/15 hover:border-emerald-500 dark:border-emerald-500/40 dark:ring-emerald-500/10 dark:hover:border-emerald-400/65"
                  : "border-slate-300/85 hover:border-primary/45 dark:border-white/15 dark:hover:border-accent/45"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition",
                      portal.active
                        ? "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "bg-primary/[0.07] text-primary ring-1 ring-primary/10 group-hover:bg-primary group-hover:text-white dark:bg-white/[0.07] dark:text-accent dark:ring-white/10 dark:group-hover:bg-accent dark:group-hover:text-primary"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>

                  {portal.active ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400"
                        aria-hidden="true"
                      />
                      <span>Signed in</span>
                    </span>
                  ) : null}
                </div>

                <h2 className="mt-5 font-display text-xl font-extrabold tracking-tight text-primary dark:text-white">
                  {portal.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                  {portal.description}
                </p>
              </div>

              <div className="mt-6 space-y-2.5">
                <span
                  className={cn(
                    "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold transition sm:text-sm",
                    portal.active
                      ? "bg-primary text-white group-hover:bg-primary-light dark:bg-accent dark:text-primary dark:group-hover:bg-accent-light"
                      : "bg-[#f1f5fa] text-primary group-hover:bg-primary group-hover:text-white dark:bg-white/[0.08] dark:text-white dark:group-hover:bg-accent dark:group-hover:text-primary"
                  )}
                >
                  <span>{portal.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                </span>

                {portal.active && portal.identity ? (
                  <p className="truncate text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {portal.identity}
                  </p>
                ) : null}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Minimal Footer Links */}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <Link
          href="/become-a-tutor"
          className="transition hover:text-primary dark:hover:text-accent"
        >
          Apply as a Tutor
        </Link>
        <span aria-hidden="true" className="text-slate-300 dark:text-white/20">
          ·
        </span>
        <Link
          href="/request-tutor?source=portal-redirect"
          className="transition hover:text-primary dark:hover:text-accent"
        >
          Request a Tutor
        </Link>
        <span aria-hidden="true" className="text-slate-300 dark:text-white/20">
          ·
        </span>
        <Link
          href="/courses"
          className="transition hover:text-primary dark:hover:text-accent"
        >
          Browse Courses
        </Link>
      </div>
    </section>
  );
}
