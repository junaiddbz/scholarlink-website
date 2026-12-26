"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareQuote,
  Moon,
  Sun,
  Users,
  X,
} from "lucide-react";
import { AdminGuard } from "@/components/admin/admin-guard";
import { useAdminContext } from "@/components/admin/admin-context";
import { useTheme } from "@/components/layout/theme-provider";
import { signOutAdmin } from "@/lib/admin-client";
import { saveLastAdminRoute } from "@/lib/admin-persistence";
import { PORTAL_ROUTES } from "@/lib/portal-routes";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  title: string;
  subtitle?: string;
  headerActions?: ReactNode;
  children: ReactNode;
}

const SWIPE_SECTION_ROUTES: readonly string[] = [
  PORTAL_ROUTES.adminRequests,
  PORTAL_ROUTES.adminReviews,
  PORTAL_ROUTES.adminAnnouncements,
  PORTAL_ROUTES.adminPrograms,
  PORTAL_ROUTES.adminTutors,
];

function shouldIgnoreSwipeTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (
    target.closest(
      "input, textarea, select, [contenteditable='true'], [data-no-swipe='true'], [role='dialog']"
    )
  ) {
    return true;
  }

  let el: HTMLElement | null = target;
  while (el && el !== document.body) {
    const style = window.getComputedStyle(el);
    const overflowX = style.overflowX;
    if (
      (overflowX === "auto" || overflowX === "scroll") &&
      el.scrollWidth > el.clientWidth + 4
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function AdminSessionEffects({
  pathname,
  refreshSummary,
}: {
  pathname: string | null;
  refreshSummary: (force?: boolean) => Promise<void>;
}) {
  useEffect(() => {
    if (pathname) {
      saveLastAdminRoute(pathname);
    }
  }, [pathname]);

  useEffect(() => {
    void refreshSummary(false);
  }, [pathname, refreshSummary]);

  return null;
}

export function AdminShell({
  title,
  subtitle,
  headerActions,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { summary, refreshSummary } = useAdminContext();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const touchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    ignored: boolean;
  } | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const currentSwipeIndex = pathname
    ? SWIPE_SECTION_ROUTES.findIndex((route) => pathname.startsWith(route))
    : -1;

  // Prefetch adjacent sections so mobile swipe navigation feels instantaneous
  useEffect(() => {
    if (currentSwipeIndex < 0) return;
    const prevRoute = SWIPE_SECTION_ROUTES[currentSwipeIndex - 1];
    const nextRoute = SWIPE_SECTION_ROUTES[currentSwipeIndex + 1];
    if (prevRoute) router.prefetch(prevRoute);
    if (nextRoute) router.prefetch(nextRoute);
  }, [currentSwipeIndex, router]);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1 || currentSwipeIndex < 0) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      ignored: shouldIgnoreSwipeTarget(event.target),
    };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.ignored || currentSwipeIndex < 0) return;
    if (event.changedTouches.length !== 1) return;

    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Date.now() - start.time;

    // Require clear horizontal swipe intent so vertical scrolling never triggers navigation
    if (elapsed > 550) return;
    if (Math.abs(dx) < 70) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.75) return;

    if (dx < 0 && currentSwipeIndex < SWIPE_SECTION_ROUTES.length - 1) {
      router.push(SWIPE_SECTION_ROUTES[currentSwipeIndex + 1]);
    } else if (dx > 0 && currentSwipeIndex > 0) {
      router.push(SWIPE_SECTION_ROUTES[currentSwipeIndex - 1]);
    }
  };

  const handleViewLiveSite = () => {
    // Hard navigation reliably exits the Admin Studio layout tree into the public site
    window.location.assign("/");
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutAdmin();
    } finally {
      // Full browser navigation clears any stale App Router layout/guard state reliably
      window.location.assign(PORTAL_ROUTES.adminLogin);
    }
  };

  // Ordered sections: Requests -> Reviews -> Announcements -> Programs -> Tutors
  const sectionNavItems = [
    {
      href: PORTAL_ROUTES.adminRequests,
      label: "Requests",
      shortLabel: "Requests",
      icon: Inbox,
      badge:
        summary.newTutorRequests > 0
          ? summary.newTutorRequests
          : summary.loaded && summary.totalTutorRequests > 0
            ? summary.totalTutorRequests
            : null,
      highlightBadge: summary.newTutorRequests > 0,
    },
    {
      href: PORTAL_ROUTES.adminReviews,
      label: "Reviews",
      shortLabel: "Reviews",
      icon: MessageSquareQuote,
      badge: summary.pendingReviews > 0 ? summary.pendingReviews : null,
      highlightBadge: summary.pendingReviews > 0,
    },
    {
      href: PORTAL_ROUTES.adminAnnouncements,
      label: "Announcements",
      shortLabel: "Updates",
      icon: Megaphone,
      badge: summary.loaded ? summary.liveAnnouncements : null,
      highlightBadge: false,
    },
    {
      href: PORTAL_ROUTES.adminPrograms,
      label: "Programs",
      shortLabel: "Programs",
      icon: BookOpen,
      badge: summary.loaded ? summary.activeCourses : null,
      highlightBadge: false,
    },
    {
      href: PORTAL_ROUTES.adminTutors,
      label: "Tutors",
      shortLabel: "Tutors",
      icon: Users,
      badge:
        summary.pendingTutorSubmissions + summary.newTutorApplications > 0
          ? summary.pendingTutorSubmissions + summary.newTutorApplications
          : summary.loaded
            ? summary.activeTutors
            : null,
      highlightBadge:
        summary.pendingTutorSubmissions + summary.newTutorApplications > 0,
    },
  ];

  const desktopNavItems = [
    {
      href: PORTAL_ROUTES.admin,
      label: "Dashboard",
      shortLabel: "Home",
      icon: LayoutDashboard,
      badge: null as number | null,
      highlightBadge: false,
    },
    ...sectionNavItems,
  ];

  const isActive = (href: string) =>
    href === PORTAL_ROUTES.admin
      ? pathname === PORTAL_ROUTES.admin
      : pathname.startsWith(href);

  return (
    <AdminGuard>
      <AdminSessionEffects pathname={pathname} refreshSummary={refreshSummary} />
      <div className="min-h-screen bg-[#e9eff6] text-slate-900 dark:bg-[#0b0a08] dark:text-[#f7f4ee] lg:flex">
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-300/80 lg:bg-white dark:lg:border-amber-100/10 dark:lg:bg-[#110f0c]">
          {/* Brand Header */}
          <div className="flex h-16 items-center gap-2.5 border-b border-slate-200/80 px-5 dark:border-white/10">
            <Link href={PORTAL_ROUTES.admin} className="flex items-center gap-2.5">
              <div className="h-8 w-8 shrink-0">
                <Image
                  src="/assets/brand/logo.png"
                  alt="Scholarlink Logo"
                  width={32}
                  height={32}
                  className="h-full w-full object-contain dark:hidden"
                />
                <Image
                  src="/assets/brand/logo-dark.png"
                  alt="Scholarlink Logo"
                  width={32}
                  height={32}
                  className="hidden h-full w-full object-contain dark:block"
                />
              </div>
              <div className="leading-none">
                <p className="font-display text-sm font-extrabold tracking-tight text-primary dark:text-white">
                  SCHOLARLINK
                </p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-accent-dark dark:text-accent">
                  Admin Studio
                </p>
              </div>
            </Link>
          </div>

          {/* Sidebar Nav */}
          <nav
            aria-label="Admin navigation"
            className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
          >
            {desktopNavItems.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition",
                    active
                      ? "bg-primary text-white shadow-sm dark:bg-accent dark:text-primary"
                      : "text-slate-600 hover:bg-slate-100 hover:text-primary dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== null ? (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-extrabold leading-none",
                        item.highlightBadge
                          ? active
                            ? "bg-white text-primary dark:bg-primary dark:text-accent"
                            : "bg-amber-500 text-primary"
                          : active
                            ? "bg-white/20 text-white dark:bg-primary/15 dark:text-primary"
                            : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                      )}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Sidebar Bottom Controls */}
          <div className="space-y-2 border-t border-slate-200/80 p-3 dark:border-amber-100/10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleViewLiveSite}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-primary/40 hover:text-primary dark:border-amber-100/15 dark:bg-[#1a1712] dark:text-stone-200 dark:hover:border-amber-300/50 dark:hover:text-accent"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View Site</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-slate-50 text-primary transition hover:border-primary/40 dark:border-amber-100/15 dark:bg-[#1a1712] dark:text-accent"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>

            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-300 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60 dark:border-amber-100/15 dark:text-stone-300 dark:hover:border-red-500/40 dark:hover:bg-red-500/10 dark:hover:text-red-300"
            >
              {signingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
            </button>
          </div>
        </aside>

        {/* Main Content Column (Swipe-enabled across the 5 admin sections on mobile) */}
        <div
          className="flex min-h-screen flex-1 flex-col lg:pl-64"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Slim Sticky Top Header */}
          <header
            className="sticky top-0 z-30 border-b border-slate-300/80 bg-white/95 backdrop-blur-xl dark:border-amber-100/10 dark:bg-[#110f0c]/95"
            style={{ paddingTop: "env(safe-area-inset-top)" }}
          >
            <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2.5 px-3.5 sm:h-16 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-2.5">
                <Link
                  href={PORTAL_ROUTES.admin}
                  aria-label="Admin Dashboard"
                  className="h-7 w-7 shrink-0 lg:hidden"
                >
                  <Image
                    src="/assets/brand/logo.png"
                    alt="Scholarlink"
                    width={28}
                    height={28}
                    className="h-full w-full object-contain dark:hidden"
                  />
                  <Image
                    src="/assets/brand/logo-dark.png"
                    alt="Scholarlink"
                    width={28}
                    height={28}
                    className="hidden h-full w-full object-contain dark:block"
                  />
                </Link>
                <div className="min-w-0 leading-tight">
                  {subtitle ? (
                    <p className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-accent-dark dark:text-accent sm:block">
                      {subtitle}
                    </p>
                  ) : null}
                  <h1 className="truncate font-display text-base font-extrabold tracking-tight text-primary dark:text-white sm:text-xl">
                    {title}
                  </h1>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {headerActions}
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-slate-50 text-primary transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-accent dark:hover:bg-white/10 lg:hidden"
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  aria-label="Open admin menu"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-slate-50 text-primary transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Page Body (Extra bottom padding on mobile for fixed bottom tab bar) */}
          <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6 lg:px-8 lg:pb-10">
            {children}
          </main>
        </div>

        {/* Fixed Mobile Bottom Navigation Bar — Exact Order: Requests, Reviews, Updates, Programs, Tutors */}
        <nav
          aria-label="Mobile admin navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-300/90 bg-white/95 shadow-[0_-8px_24px_-14px_rgba(0,40,85,0.22)] backdrop-blur-xl dark:border-amber-100/15 dark:bg-[#110f0c]/95 dark:shadow-none lg:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <div className="mx-auto grid h-16 max-w-xl grid-cols-5 items-stretch px-1">
            {sectionNavItems.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-bold transition",
                    active
                      ? "text-primary dark:text-accent"
                      : "text-slate-500 hover:text-primary dark:text-slate-400 dark:hover:text-white"
                  )}
                >
                  {active ? (
                    <span className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-primary dark:bg-accent" />
                  ) : null}
                  <span
                    className={cn(
                      "relative flex h-7 w-11 items-center justify-center rounded-full transition",
                      active
                        ? "bg-primary/10 dark:bg-accent/15"
                        : "bg-transparent"
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    {item.highlightBadge && item.badge ? (
                      <span className="absolute -right-0.5 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-extrabold text-primary shadow-sm">
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate leading-none">{item.shortLabel}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Mobile Quick Utility Sheet (Dashboard, View Site, Sign Out) */}
        {menuOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            className="fixed inset-0 z-[80] flex items-end justify-center bg-black/65 p-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:items-center lg:hidden"
            onClick={() => {
              if (!signingOut) setMenuOpen(false);
            }}
          >
            <div
              className="w-full max-w-sm rounded-3xl border border-slate-300/90 bg-white p-5 shadow-2xl dark:border-amber-100/15 dark:bg-[#161410]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="font-display text-sm font-extrabold text-primary dark:text-[#f7f4ee]">
                    Scholarlink Admin
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-stone-400">
                    Tip: Swipe left or right to switch sections
                  </p>
                </div>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-600 dark:border-amber-100/15 dark:text-stone-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                <Link
                  href={PORTAL_ROUTES.admin}
                  className="flex min-h-[44px] items-center justify-between rounded-2xl border border-slate-200 bg-[#f4f7fb] px-4 py-3 text-xs font-bold text-primary dark:border-amber-100/10 dark:bg-[#1e1b16] dark:text-[#f7f4ee]"
                >
                  <span className="flex items-center gap-2.5">
                    <LayoutDashboard className="h-4 w-4 text-accent-dark dark:text-accent" />
                    <span>Overview Dashboard</span>
                  </span>
                </Link>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleViewLiveSite}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-primary dark:border-amber-100/15 dark:bg-[#1e1b16] dark:text-stone-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>View Live Site</span>
                  </button>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleSignOut()}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-4 py-3 text-xs font-bold text-red-700 disabled:opacity-60 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-300"
                  >
                    {signingOut ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <LogOut className="h-3.5 w-3.5" />
                    )}
                    <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AdminGuard>
  );
}
