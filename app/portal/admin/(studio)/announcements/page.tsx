"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock3,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminDrawerSection,
  AdminEditorDrawer,
} from "@/components/admin/admin-editor-drawer";
import { AnnouncementCtaBuilder } from "@/components/admin/announcement-cta-builder";
import { useAdminContext } from "@/components/admin/admin-context";
import { useCatalogData } from "@/hooks/use-catalog-data";
import { adminFetch } from "@/lib/admin-client";
import {
  readAdminCache,
  useAdminDraft,
  usePersistedState,
  writeAdminCache,
} from "@/lib/admin-persistence";
import {
  isAnnouncementActive,
  parseAnnouncementTime,
  type AnnouncementCtaStyle,
  type AnnouncementItem,
} from "@/lib/announcements";

type AnnouncementForm = {
  title: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
  ctaStyle: AnnouncementCtaStyle | "";
  priority: AnnouncementItem["priority"];
  isPublished: boolean;
  isPinned: boolean;
  publishAt: string;
  expiresAt: string;
};

type StatusFilter = "all" | "live" | "scheduled" | "draft";

const EMPTY_FORM: AnnouncementForm = {
  title: "",
  message: "",
  ctaLabel: "",
  ctaHref: "",
  ctaStyle: "",
  priority: 3,
  isPublished: true,
  isPinned: false,
  publishAt: "",
  expiresAt: "",
};

function toInputDateTime(value?: string | null) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const tzOffsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

function toIsoDateTime(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}

function formFromItem(item: AnnouncementItem): AnnouncementForm {
  return {
    title: item.title,
    message: item.message,
    ctaLabel: item.ctaLabel ?? "",
    ctaHref: item.ctaHref ?? "",
    ctaStyle: item.ctaStyle ?? "",
    priority: item.priority,
    isPublished: item.isPublished,
    isPinned: item.isPinned,
    publishAt: toInputDateTime(item.publishAt),
    expiresAt: toInputDateTime(item.expiresAt),
  };
}

function getAnnouncementStatus(item: AnnouncementItem) {
  const nowMs = Date.now();
  if (!item.isPublished) {
    return "Draft" as const;
  }
  const publishAtMs = parseAnnouncementTime(item.publishAt);
  if (publishAtMs !== null && publishAtMs > nowMs) {
    return "Scheduled" as const;
  }
  return isAnnouncementActive(item, nowMs) ? ("Live" as const) : ("Expired" as const);
}

function validateForm(form: AnnouncementForm) {
  if (!form.title.trim() || !form.message.trim()) {
    return "Title and message are required.";
  }
  const ctaLabel = form.ctaLabel.trim();
  const ctaHref = form.ctaHref.trim();
  if (Boolean(ctaLabel) !== Boolean(ctaHref)) {
    return "Provide both Button Label and Destination URL together, or switch to Auto WhatsApp.";
  }
  if (ctaHref && !ctaHref.startsWith("/")) {
    try {
      const parsed = new URL(ctaHref);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return "Destination URL must start with / or https://";
      }
    } catch {
      return "Destination URL must be a valid path (starting with /) or full URL (https://...).";
    }
  }
  const publishAt = toIsoDateTime(form.publishAt);
  const expiresAt = toIsoDateTime(form.expiresAt);
  if (form.publishAt && !publishAt) {
    return "Publish datetime is invalid.";
  }
  if (form.expiresAt && !expiresAt) {
    return "Expiry datetime is invalid.";
  }
  if (publishAt && expiresAt && Date.parse(expiresAt) <= Date.parse(publishAt)) {
    return "Expiry datetime must be after publish datetime.";
  }
  return "";
}

function formatDateBadge(iso?: string | null) {
  if (!iso) {
    return null;
  }
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) {
    return null;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(ms));
}

function AdminAnnouncementsContent() {
  const searchParams = useSearchParams();
  const openNewParam = searchParams.get("new") === "1";

  const { refreshSummary, notifySuccess, notifyError } = useAdminContext();
  const { categories, programs } = useCatalogData();

  const [items, setItems] = useState<AnnouncementItem[]>(() => {
    return readAdminCache<AnnouncementItem[]>("announcements_list", 180_000) ?? [];
  });
  const [loading, setLoading] = useState(() => items.length === 0);

  const [statusFilter, setStatusFilter] = usePersistedState<StatusFilter>(
    "announcements_filter",
    "all"
  );
  const [searchQuery, setSearchQuery] = usePersistedState<string>(
    "announcements_search",
    ""
  );

  const {
    draft: form,
    setDraft: setForm,
    loadRecord,
    clearDraft,
    restoredFromDraft,
  } = useAdminDraft<AnnouncementForm>("announcement_editor", EMPTY_FORM);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    try {
      const json = await adminFetch<{ data: AnnouncementItem[] }>(
        "/api/admin/announcements",
        { cache: "no-store" }
      );
      const fetched = json.data ?? [];
      setItems(fetched);
      writeAdminCache("announcements_list", fetched);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to load announcements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (openNewParam) {
      setSelectedId("");
      setDrawerOpen(true);
    }
  }, [openNewParam]);

  const statusCounts = useMemo(() => {
    let live = 0;
    let scheduled = 0;
    let draft = 0;
    for (const item of items) {
      const st = getAnnouncementStatus(item);
      if (st === "Live") live += 1;
      else if (st === "Scheduled") scheduled += 1;
      else draft += 1;
    }
    return { all: items.length, live, scheduled, draft };
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const st = getAnnouncementStatus(item);
      if (statusFilter === "live" && st !== "Live") return false;
      if (statusFilter === "scheduled" && st !== "Scheduled") return false;
      if (statusFilter === "draft" && st !== "Draft" && st !== "Expired") return false;
      if (q) {
        const hay = `${item.title} ${item.message} ${item.ctaLabel ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchQuery, statusFilter]);

  const openCreateDrawer = () => {
    setSelectedId("");
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: AnnouncementItem) => {
    setSelectedId(item.id);
    loadRecord(formFromItem(item));
    setDrawerOpen(true);
  };

  const quickToggle = async (
    item: AnnouncementItem,
    patch: Partial<Pick<AnnouncementItem, "isPublished" | "isPinned">>,
    label: string
  ) => {
    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/announcements", {
        method: "POST",
        body: JSON.stringify({
          ...item,
          ...patch,
        }),
      });
      await load();
      void refreshSummary(true);
      notifySuccess(label);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to update announcement.");
    } finally {
      setBusyId(null);
    }
  };

  const commitSave = async (asDraft?: boolean) => {
    const errMsg = validateForm(form);
    if (errMsg) {
      notifyError(errMsg);
      return;
    }

    const nextPublished = asDraft !== undefined ? !asDraft : form.isPublished;

    setSaving(true);
    try {
      const payload: Partial<AnnouncementItem> = {
        ...(selectedId ? { id: selectedId } : {}),
        title: form.title.trim(),
        message: form.message.trim(),
        ctaLabel: form.ctaLabel.trim() || null,
        ctaHref: form.ctaHref.trim() || null,
        ctaStyle:
          form.ctaLabel.trim() && form.ctaHref.trim()
            ? form.ctaStyle || null
            : null,
        priority: form.priority,
        isPublished: nextPublished,
        isPinned: form.isPinned,
        publishAt: toIsoDateTime(form.publishAt),
        expiresAt: toIsoDateTime(form.expiresAt),
      };

      await adminFetch<{ ok: boolean }>("/api/admin/announcements", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      await load();
      void refreshSummary(true);
      clearDraft(EMPTY_FORM);
      setDrawerOpen(false);
      notifySuccess(
        !nextPublished
          ? "Announcement saved as draft."
          : selectedId
            ? "Announcement updated."
            : "Announcement published!"
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to save announcement.");
    } finally {
      setSaving(false);
    }
  };

  const removeItem = async (id: string) => {
    if (!window.confirm("Delete this announcement permanently?")) {
      return;
    }
    setBusyId(id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/announcements", {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      await load();
      void refreshSummary(true);
      if (selectedId === id) {
        setDrawerOpen(false);
        clearDraft(EMPTY_FORM);
      }
      notifySuccess("Announcement deleted.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to delete announcement.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      title="Announcements"
      subtitle="Homepage Updates"
      headerActions={
        <button
          type="button"
          onClick={openCreateDrawer}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light sm:px-3.5"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="sm:hidden">New</span>
          <span className="hidden sm:inline">New Update</span>
        </button>
      }
    >
      <div className="space-y-4">
        {/* Filter Tabs + Search */}
        <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-300/85 bg-white p-3.5 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-4">
          <div
            data-no-swipe="true"
            className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            {(
              [
                { id: "all", label: "All", count: statusCounts.all },
                { id: "live", label: "Live", count: statusCounts.live },
                { id: "scheduled", label: "Scheduled", count: statusCounts.scheduled },
                { id: "draft", label: "Draft / Expired", count: statusCounts.draft },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-primary/40 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px] leading-none dark:bg-white/10">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search announcements..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-accent focus:outline-none dark:border-white/15 dark:bg-[#09090b] dark:text-slate-100"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Announcements List */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={`ann-skel-${i}`}
                className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#111115]"
              />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center dark:border-white/15 dark:bg-[#111115]">
            <p className="text-sm font-bold text-primary dark:text-white">
              No announcements in this view.
            </p>
            <button
              type="button"
              onClick={openCreateDrawer}
              className="mt-3 rounded-full bg-accent px-5 py-2 text-xs font-extrabold text-primary"
            >
              + Post Announcement
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleItems.map((item) => {
              const status = getAnnouncementStatus(item);
              const isBusy = busyId === item.id;
              const postedDate = formatDateBadge(item.publishAt ?? item.createdAt);

              return (
                <article
                  key={item.id}
                  className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 pl-5 shadow-[0_6px_20px_-16px_rgba(0,40,85,0.16)] dark:border-white/10 dark:bg-[#111115] dark:shadow-none sm:p-5 sm:pl-6"
                >
                  <div
                    className={`pointer-events-none absolute inset-y-0 left-0 w-1 ${
                      status === "Live"
                        ? "bg-accent"
                        : status === "Scheduled"
                        ? "bg-sky-500"
                        : "bg-slate-300 dark:bg-white/20"
                    }`}
                    aria-hidden="true"
                  />

                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            status === "Live"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : status === "Scheduled"
                              ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                              : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                          }`}
                        >
                          {status}
                        </span>
                        {item.isPinned ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase text-accent-dark dark:text-accent">
                            <Pin className="h-2.5 w-2.5" />
                            Pinned
                          </span>
                        ) : null}
                        <span className="text-[11px] font-semibold text-slate-400">
                          Priority {item.priority}
                        </span>
                        {postedDate ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <Clock3 className="h-3 w-3" />
                            {postedDate}
                          </span>
                        ) : null}
                      </div>

                      <h3 className="mt-1.5 font-display text-sm font-extrabold text-primary dark:text-white sm:text-base">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-3 whitespace-pre-line text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                        {item.message}
                      </p>
                    </div>
                  </div>

                  {/* 1-Tap Quick Actions */}
                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void quickToggle(
                          item,
                          { isPublished: !item.isPublished },
                          item.isPublished
                            ? "Announcement moved to Draft."
                            : "Announcement is now Live!"
                        )
                      }
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition disabled:opacity-50 ${
                        item.isPublished
                          ? "border border-slate-200 text-slate-600 hover:border-primary hover:text-primary dark:border-white/15 dark:text-slate-300"
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{item.isPublished ? "Set Draft" : "Publish Now"}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void quickToggle(
                          item,
                          { isPinned: !item.isPinned },
                          item.isPinned ? "Announcement unpinned." : "Announcement pinned to top!"
                        )
                      }
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-900 disabled:opacity-50 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                    >
                      <Pin className="h-3 w-3" />
                      <span>{item.isPinned ? "Unpin" : "Pin"}</span>
                    </button>

                    <div className="ml-auto flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(item)}
                        className="inline-flex min-h-[36px] items-center rounded-full border border-primary/30 px-3.5 text-xs font-bold text-primary dark:border-white/20 dark:text-slate-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void removeItem(item.id)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-red-200 px-3 text-xs font-bold text-red-700 dark:border-red-500/35 dark:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Slide-Over Editor Drawer */}
      <AdminEditorDrawer
        open={drawerOpen}
        title={selectedId ? "Edit Announcement" : "Post Announcement"}
        subtitle="Homepage Notice Rail"
        restoredFromDraft={!selectedId && restoredFromDraft}
        onDiscardDraft={() => clearDraft(EMPTY_FORM)}
        onClose={() => setDrawerOpen(false)}
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving || !form.title.trim() || !form.message.trim()}
              onClick={() => void commitSave(true)}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-full border border-amber-400/80 bg-amber-50 px-4 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
            >
              Draft
            </button>
            <button
              type="button"
              disabled={saving || !form.title.trim() || !form.message.trim()}
              onClick={() => void commitSave(false)}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full bg-accent px-5 text-xs font-extrabold text-primary transition hover:bg-accent-light disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : selectedId && form.isPublished
                  ? "Save Changes"
                  : "Publish Update"}
            </button>
          </div>
        }
      >
        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Headline *
            </label>
            <input
              className="form-field w-full"
              placeholder="e.g., New Spoken English Batch Starting Soon"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Announcement Message *
            </label>
            <textarea
              className="form-field min-h-[120px] w-full"
              placeholder="Write full announcement details (line breaks are preserved when users click Read Full)..."
              value={form.message}
              onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
            />
          </div>

          <AnnouncementCtaBuilder
            key={selectedId || "new-announcement"}
            title={form.title}
            ctaLabel={form.ctaLabel}
            ctaHref={form.ctaHref}
            ctaStyle={form.ctaStyle}
            categories={categories}
            programs={programs}
            onChange={(patch) =>
              setForm((prev) => ({
                ...prev,
                ...patch,
              }))
            }
          />

          <AdminDrawerSection
            title="Scheduling & Display"
            description="Priority, pin to top, or schedule start/expiry dates"
            badge={
              form.isPinned
                ? `Pinned · P${form.priority}`
                : form.publishAt || form.expiresAt
                ? "Scheduled"
                : `Priority ${form.priority}`
            }
            defaultOpen={Boolean(form.publishAt || form.expiresAt || form.isPinned)}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Priority (1 = High)
                </label>
                <select
                  className="form-field w-full"
                  value={form.priority}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      priority: Number(e.target.value) as AnnouncementItem["priority"],
                    }))
                  }
                >
                  {[1, 2, 3, 4, 5].map((p) => (
                    <option key={p} value={p}>
                      Priority {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Publish At (Optional)
                </label>
                <input
                  type="datetime-local"
                  className="form-field w-full"
                  value={form.publishAt}
                  onChange={(e) => setForm((prev) => ({ ...prev, publishAt: e.target.value }))}
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Expires At (Optional)
                </label>
                <input
                  type="datetime-local"
                  className="form-field w-full"
                  value={form.expiresAt}
                  onChange={(e) => setForm((prev) => ({ ...prev, expiresAt: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-[#09090b] dark:text-slate-200">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm((prev) => ({ ...prev, isPublished: e.target.checked }))}
                />
                Published
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.isPinned}
                  onChange={(e) => setForm((prev) => ({ ...prev, isPinned: e.target.checked }))}
                />
                Pin as Top Notice
              </label>
            </div>
          </AdminDrawerSection>
        </div>
      </AdminEditorDrawer>
    </AdminShell>
  );
}

export default function AdminAnnouncementsPage() {
  return (
    <Suspense fallback={null}>
      <AdminAnnouncementsContent />
    </Suspense>
  );
}
