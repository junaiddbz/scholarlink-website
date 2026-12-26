"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  ExternalLink,
  FolderKanban,
  Inbox,
  Link2,
  Megaphone,
  MessageCircle,
  MessageSquareQuote,
  Plus,
  RefreshCw,
  Star,
  UserPlus,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  useAdminContext,
  type AdminRecentRequest,
} from "@/components/admin/admin-context";
import { PORTAL_ROUTES } from "@/lib/portal-routes";
import { cn } from "@/lib/utils";

const REQUEST_STATUS_BADGE: Record<
  AdminRecentRequest["status"],
  { label: string; className: string }
> = {
  new: {
    label: "New",
    className:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300",
  },
  contacted: {
    label: "Contacted",
    className:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300",
  },
  scheduled: {
    label: "Demo",
    className:
      "border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300",
  },
  enrolled: {
    label: "Enrolled",
    className:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  archived: {
    label: "Archived",
    className:
      "border-slate-300 bg-slate-100 text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-400",
  },
};

function formatRelativeTime(iso?: string): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(ms));
}

function buildQuickWhatsAppHref(req: AdminRecentRequest): string {
  const digits = (req.guardianPhone || "").replace(/[^0-9]/g, "");
  const text = `Assalam o Alaikum, this is Scholarlink Online Tutors following up on request ${req.referenceCode} for ${req.studentName} (${req.programSummary}).`;
  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export default function AdminDashboardPage() {
  const { summary, refreshSummary, notifySuccess } = useAdminContext();
  const [refreshing, setRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshSummary(true);
    setRefreshing(false);
    notifySuccess("Dashboard synced.");
  };

  const handleCopyPath = async (key: string, path: string, label: string) => {
    const url =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      notifySuccess(`${label} link copied.`);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      notifySuccess(url);
    }
  };

  // Unified Action Inbox items (replaces 4 stacked legacy banners)
  const attentionItems = [
    summary.newTutorRequests > 0
      ? {
          id: "requests",
          href: PORTAL_ROUTES.adminRequests,
          title: `${summary.newTutorRequests} new student ${
            summary.newTutorRequests === 1 ? "request" : "requests"
          }`,
          detail: "Follow up to schedule a free trial demo",
          count: summary.newTutorRequests,
          tone: "amber" as const,
          icon: Inbox,
        }
      : null,
    summary.pendingReviews > 0
      ? {
          id: "reviews",
          href: PORTAL_ROUTES.adminReviews,
          title: `${summary.pendingReviews} pending ${
            summary.pendingReviews === 1 ? "review" : "reviews"
          }`,
          detail: "Inspect & publish family feedback",
          count: summary.pendingReviews,
          tone: "amber" as const,
          icon: MessageSquareQuote,
        }
      : null,
    summary.newTutorApplications > 0
      ? {
          id: "applications",
          href: `${PORTAL_ROUTES.adminTutors}?tab=applications`,
          title: `${summary.newTutorApplications} new tutor ${
            summary.newTutorApplications === 1 ? "application" : "applications"
          }`,
          detail: "Review applicant profile & interview",
          count: summary.newTutorApplications,
          tone: "emerald" as const,
          icon: UserPlus,
        }
      : null,
    summary.pendingTutorSubmissions > 0
      ? {
          id: "submissions",
          href: `${PORTAL_ROUTES.adminTutors}?tab=pending`,
          title: `${summary.pendingTutorSubmissions} tutor profile ${
            summary.pendingTutorSubmissions === 1 ? "edit" : "edits"
          }`,
          detail: "Approve pending tutor self-updates",
          count: summary.pendingTutorSubmissions,
          tone: "amber" as const,
          icon: Users,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  const totalAttentionCount = attentionItems.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const scheduledCount = summary.scheduledTutorRequests ?? 0;
  const enrolledCount = summary.enrolledTutorRequests ?? 0;
  const tutoringCount = summary.activeTutoringPrograms ?? 0;
  const courseCount = summary.activeCoursePrograms ?? 0;
  const recentRequests = summary.recentRequests ?? [];

  const statTiles = [
    {
      href: PORTAL_ROUTES.adminRequests,
      label: "Requests",
      value: summary.loaded ? String(summary.totalTutorRequests) : "–",
      sub: summary.loaded
        ? summary.newTutorRequests > 0
          ? `${summary.newTutorRequests} new · ${scheduledCount} demo`
          : `${scheduledCount} demo · ${enrolledCount} enrolled`
        : "Syncing...",
      highlight: summary.newTutorRequests > 0,
      badge: summary.newTutorRequests > 0 ? `${summary.newTutorRequests} new` : null,
      icon: Inbox,
    },
    {
      href: PORTAL_ROUTES.adminReviews,
      label: "Reviews",
      value: summary.loaded ? String(summary.publishedReviews) : "–",
      sub: summary.loaded
        ? summary.pendingReviews > 0
          ? `${summary.pendingReviews} awaiting approval`
          : summary.averageRating
          ? `Verified · ${summary.averageRating} avg`
          : "All published"
        : "Syncing...",
      highlight: summary.pendingReviews > 0,
      badge:
        summary.pendingReviews > 0
          ? `${summary.pendingReviews} pending`
          : summary.averageRating
          ? `★ ${summary.averageRating}`
          : null,
      icon: MessageSquareQuote,
    },
    {
      href: PORTAL_ROUTES.adminPrograms,
      label: "Programs",
      value: summary.loaded ? String(summary.activeCourses) : "–",
      sub: summary.loaded
        ? `${tutoringCount} tutoring · ${courseCount} courses`
        : "Syncing...",
      highlight: false,
      badge: null,
      icon: BookOpen,
    },
    {
      href:
        summary.newTutorApplications > 0
          ? `${PORTAL_ROUTES.adminTutors}?tab=applications`
          : summary.pendingTutorSubmissions > 0
          ? `${PORTAL_ROUTES.adminTutors}?tab=pending`
          : PORTAL_ROUTES.adminTutors,
      label: "Tutors",
      value: summary.loaded ? String(summary.activeTutors) : "–",
      sub: summary.loaded
        ? summary.newTutorApplications > 0
          ? `${summary.newTutorApplications} new application${
              summary.newTutorApplications === 1 ? "" : "s"
            }`
          : summary.pendingTutorSubmissions > 0
          ? `${summary.pendingTutorSubmissions} edit${
              summary.pendingTutorSubmissions === 1 ? "" : "s"
            } pending`
          : `${summary.totalTutors} total profiles`
        : "Syncing...",
      highlight:
        summary.newTutorApplications > 0 || summary.pendingTutorSubmissions > 0,
      badge:
        summary.newTutorApplications + summary.pendingTutorSubmissions > 0
          ? `${
              summary.newTutorApplications + summary.pendingTutorSubmissions
            } action`
          : null,
      icon: Users,
    },
  ];

  const quickActions = [
    {
      href: `${PORTAL_ROUTES.adminReviews}?invite=1`,
      label: "Invite Review",
      icon: Link2,
      tone: "emerald" as const,
    },
    {
      href: `${PORTAL_ROUTES.adminAnnouncements}?new=1`,
      label: "New Update",
      icon: Megaphone,
      tone: "default" as const,
    },
    {
      href: `${PORTAL_ROUTES.adminPrograms}?new=1`,
      label: "Add Program",
      icon: Plus,
      tone: "default" as const,
    },
    {
      href: `${PORTAL_ROUTES.adminTutors}?new=1`,
      label: "Add Tutor",
      icon: UserPlus,
      tone: "default" as const,
    },
  ];

  return (
    <AdminShell
      title="Dashboard"
      subtitle="Academy Overview"
      headerActions={
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          aria-label="Sync dashboard"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 text-xs font-bold text-primary transition hover:border-primary/40 disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-accent/50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">
            {summary.syncedAt ? `Sync · ${formatRelativeTime(summary.syncedAt)}` : "Sync"}
          </span>
        </button>
      }
    >
      <div className="space-y-4 sm:space-y-5">
        {/* 1. Unified Action Inbox (Compact & Scannable) */}
        {summary.loaded ? (
          attentionItems.length > 0 ? (
            <section
              aria-label="Needs attention"
              className="overflow-hidden rounded-2xl border border-amber-300/90 bg-white shadow-sm dark:border-amber-500/35 dark:bg-[#111115] dark:shadow-none"
            >
              <div className="flex items-center justify-between border-b border-amber-200/80 bg-amber-50/90 px-4 py-2.5 dark:border-amber-500/20 dark:bg-amber-500/10">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <h2 className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-amber-900 dark:text-amber-300">
                    Needs Attention
                  </h2>
                </div>
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-primary">
                  {totalAttentionCount}
                </span>
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                {attentionItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="group flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                            item.tone === "emerald"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-primary dark:text-white sm:text-sm">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary dark:group-hover:text-accent" />
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-300/80 bg-emerald-50/80 px-4 py-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  All caught up — no pending requests, reviews, or tutor approvals.
                </p>
              </div>
              {summary.averageRating ? (
                <span className="hidden shrink-0 items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-extrabold text-primary dark:bg-black/30 dark:text-accent sm:inline-flex">
                  <Star className="h-3 w-3 fill-accent text-accent" />
                  {summary.averageRating}
                </span>
              ) : null}
            </div>
          )
        ) : null}

        {/* 2. Live Metric Tiles (2x2 on mobile, 4-up on desktop) */}
        <section aria-label="Academy live metrics">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
            {statTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link
                  key={tile.label}
                  href={tile.href}
                  className={cn(
                    "group flex flex-col justify-between rounded-2xl border bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 dark:bg-[#111115] dark:shadow-none sm:p-4",
                    tile.highlight
                      ? "border-amber-300/90 dark:border-amber-500/40"
                      : "border-slate-300/85 hover:border-primary/40 dark:border-white/12 dark:hover:border-accent/45"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-white/10 dark:text-accent">
                      <Icon className="h-4 w-4" />
                    </span>
                    {tile.badge ? (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-extrabold leading-none",
                          tile.highlight
                            ? "bg-amber-500 text-primary"
                            : "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-accent"
                        )}
                      >
                        {tile.badge}
                      </span>
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary dark:group-hover:text-accent" />
                    )}
                  </div>
                  <div className="mt-3">
                    <p className="font-display text-2xl font-extrabold leading-none text-primary dark:text-white sm:text-3xl">
                      {tile.value}
                    </p>
                    <p className="mt-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                      {tile.label}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {tile.sub}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. Operational Split: Recent Inquiries (Left) + Quick Actions & Tools (Right) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Recent Inquiries Feed */}
          <section
            aria-label="Recent student requests"
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-300/85 bg-white shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none lg:col-span-7"
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Inbox className="h-4 w-4 text-primary dark:text-accent" />
                <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary dark:text-white">
                  Recent Requests
                </h2>
              </div>
              <Link
                href={PORTAL_ROUTES.adminRequests}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary transition hover:text-accent-dark dark:text-accent dark:hover:text-accent-light"
              >
                <span>Open Inbox</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!summary.loaded ? (
              <div className="space-y-2.5 p-4">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={`req-skel-${idx}`}
                    className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5"
                  />
                ))}
              </div>
            ) : recentRequests.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
                <Inbox className="h-7 w-7 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-xs font-bold text-primary dark:text-white">
                  No active student inquiries yet
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  New submissions from /request-tutor appear here immediately.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                {recentRequests.map((req) => {
                  const statusMeta =
                    REQUEST_STATUS_BADGE[req.status] ?? REQUEST_STATUS_BADGE.new;
                  return (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50/80 dark:hover:bg-white/[0.02]"
                    >
                      <Link
                        href={PORTAL_ROUTES.adminRequests}
                        className="min-w-0 flex-1"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary dark:bg-white/10 dark:text-accent">
                            {req.referenceCode}
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px] font-bold leading-none",
                              statusMeta.className
                            )}
                          >
                            {statusMeta.label}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {formatRelativeTime(req.submittedAt)}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-extrabold text-primary dark:text-white">
                          {req.studentName}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {req.programSummary}
                        </p>
                      </Link>

                      <a
                        href={buildQuickWhatsAppHref(req)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Message ${req.studentName} on WhatsApp`}
                        title="Reply on WhatsApp"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right Column: Quick Actions + Studio Shortcuts */}
          <div className="space-y-4 lg:col-span-5">
            {/* Compact 2x2 Quick Actions */}
            <section
              aria-label="Quick actions"
              className="rounded-2xl border border-slate-300/85 bg-white p-4 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none"
            >
              <h2 className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Quick Actions
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {quickActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link
                      key={action.href}
                      href={action.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition",
                        action.tone === "emerald"
                          ? "border-emerald-200 bg-emerald-50/80 text-emerald-900 hover:border-emerald-400 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
                          : "border-slate-200 bg-[#f6f9fc] text-primary hover:border-primary/40 hover:bg-white dark:border-white/10 dark:bg-[#18181f] dark:text-white dark:hover:border-accent/45"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                          action.tone === "emerald"
                            ? "bg-emerald-600 text-white"
                            : "bg-primary/10 text-primary dark:bg-accent/15 dark:text-accent"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">{action.label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Studio Utilities & Direct Share Links */}
            <section
              aria-label="Studio shortcuts"
              className="overflow-hidden rounded-2xl border border-slate-300/85 bg-white shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none"
            >
              <div className="border-b border-slate-200/80 px-4 py-2.5 dark:border-white/10">
                <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  Studio & Share Links
                </h2>
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-white/10">
                <Link
                  href={PORTAL_ROUTES.adminAnnouncements}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-bold text-primary transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/[0.03]"
                >
                  <span className="flex items-center gap-2.5">
                    <Megaphone className="h-4 w-4 text-slate-400" />
                    <span>Homepage Updates</span>
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {summary.loaded ? `${summary.liveAnnouncements} live` : "–"}
                  </span>
                </Link>

                <Link
                  href={`${PORTAL_ROUTES.adminPrograms}?tab=categories`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-bold text-primary transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/[0.03]"
                >
                  <span className="flex items-center gap-2.5">
                    <FolderKanban className="h-4 w-4 text-slate-400" />
                    <span>Course Categories</span>
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {summary.loaded ? `${summary.activeCategories} active` : "–"}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() =>
                    void handleCopyPath("tutor-portal", PORTAL_ROUTES.tutor, "Tutor Portal")
                  }
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs font-bold text-primary transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/[0.03]"
                >
                  <span className="flex items-center gap-2.5">
                    <Users className="h-4 w-4 text-slate-400" />
                    <span>Tutor Portal Link</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
                    {copiedKey === "tutor-portal" ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void handleCopyPath("request-form", "/request-tutor", "Request Form")
                  }
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs font-bold text-primary transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/[0.03]"
                >
                  <span className="flex items-center gap-2.5">
                    <ExternalLink className="h-4 w-4 text-slate-400" />
                    <span>Student Request Form</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
                    {copiedKey === "request-form" ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
