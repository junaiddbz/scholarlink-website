"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  Clock3,
  Globe,
  Inbox,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Search,
  StickyNote,
  Trash2,
  UserCheck,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { useAdminContext } from "@/components/admin/admin-context";
import { adminFetch } from "@/lib/admin-client";
import type {
  TutorRequestRecord,
  TutorRequestStatus,
} from "@/lib/tutor-request";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: {
  id: TutorRequestStatus;
  label: string;
  shortLabel: string;
  badgeClass: string;
}[] = [
  {
    id: "new",
    label: "New",
    shortLabel: "New",
    badgeClass:
      "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  },
  {
    id: "contacted",
    label: "Contacted",
    shortLabel: "Contacted",
    badgeClass:
      "bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30",
  },
  {
    id: "scheduled",
    label: "Demo Scheduled",
    shortLabel: "Demo",
    badgeClass:
      "bg-violet-100 text-violet-900 border-violet-300 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30",
  },
  {
    id: "enrolled",
    label: "Enrolled",
    shortLabel: "Enrolled",
    badgeClass:
      "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  },
  {
    id: "archived",
    label: "Archived",
    shortLabel: "Archived",
    badgeClass:
      "bg-slate-200 text-slate-700 border-slate-300 dark:bg-white/10 dark:text-slate-400 dark:border-white/15",
  },
];

function formatTimestamp(iso?: string) {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

function buildDirectWhatsAppLink(req: TutorRequestRecord): string | null {
  const digits = req.guardianPhone.replace(/\D/g, "");
  if (digits.length < 7) return null;
  const msg = `Assalam o Alaikum ${req.guardianName}! This is Scholarlink Online Tutors following up on your request (${req.referenceCode}) for ${req.studentName} (${req.targetSubjects.join(", ")}). When is a good time for your free trial demo class?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export default function AdminRequestsPage() {
  const { notifyError, notifySuccess, refreshSummary } = useAdminContext();
  const [items, setItems] = useState<TutorRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | TutorRequestStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});
  const [openNotesId, setOpenNotesId] = useState<Record<string, boolean>>({});

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const json = await adminFetch<{ data: TutorRequestRecord[] }>(
        "/api/admin/requests"
      );
      const list = json.data ?? [];
      setItems(list);
      setNotesDrafts(
        Object.fromEntries(list.map((r) => [r.id, r.adminNotes ?? ""]))
      );
    } catch (err) {
      notifyError(
        err instanceof Error ? err.message : "Failed to load tutor requests."
      );
    } finally {
      setLoading(false);
    }
  }, [notifyError]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: items.length };
    for (const s of STATUS_OPTIONS) {
      map[s.id] = items.filter((r) => r.status === s.id).length;
    }
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        item.referenceCode,
        item.studentName,
        item.guardianName,
        item.guardianEmail,
        item.guardianPhone,
        item.currentGrade,
        item.schoolCurriculum ?? "",
        item.country,
        item.preferredTutorName ?? "",
        item.targetSubjects.join(" "),
        item.goals ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, searchQuery, statusFilter]);

  const handleStatusChange = async (
    id: string,
    status: TutorRequestStatus
  ) => {
    setBusyId(id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/requests", {
        method: "PATCH",
        body: JSON.stringify({ id, status }),
      });
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      void refreshSummary(true);
      notifySuccess(`Status updated to ${status}.`);
    } catch (err) {
      notifyError(
        err instanceof Error ? err.message : "Failed to update status."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNotes = async (id: string) => {
    setBusyId(id);
    try {
      const adminNotes = notesDrafts[id] ?? "";
      await adminFetch<{ ok: boolean }>("/api/admin/requests", {
        method: "PATCH",
        body: JSON.stringify({ id, adminNotes }),
      });
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, adminNotes: adminNotes.trim() || null } : item
        )
      );
      notifySuccess("Coordinator note saved.");
    } catch (err) {
      notifyError(
        err instanceof Error ? err.message : "Failed to save notes."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: TutorRequestRecord) => {
    if (
      !window.confirm(
        `Delete request ${item.referenceCode} (${item.studentName}) permanently?`
      )
    ) {
      return;
    }
    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/requests", {
        method: "DELETE",
        body: JSON.stringify({ id: item.id }),
      });
      setItems((prev) => prev.filter((r) => r.id !== item.id));
      void refreshSummary(true);
      notifySuccess("Request deleted.");
    } catch (err) {
      notifyError(
        err instanceof Error ? err.message : "Failed to delete request."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      title="Requests"
      subtitle="Incoming Demo & Course Inquiries"
    >
      {/* Compact Single-Row Scrollable Status Strip + Search */}
      <div className="mb-4 space-y-2.5 rounded-2xl border border-slate-300/85 bg-white p-3.5 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:mb-5 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:space-y-0 sm:p-4">
        <div
          data-no-swipe="true"
          className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
        >
          {(
            [
              { id: "all", label: "All", shortLabel: "All" },
              ...STATUS_OPTIONS.map((s) => ({
                id: s.id,
                label: s.label,
                shortLabel: s.shortLabel,
              })),
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition",
                  active
                    ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                    : "border-slate-300/85 bg-[#f8fafc] text-primary hover:border-primary/50 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
                )}
              >
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none",
                    active
                      ? "bg-white/20 text-white dark:bg-primary/15 dark:text-primary"
                      : "bg-slate-200/90 text-slate-700 dark:bg-white/10 dark:text-slate-300"
                  )}
                >
                  {counts[tab.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, ref, subject..."
            className="form-field w-full py-2 pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      {/* Request Cards */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-300/85 bg-white py-14 text-sm text-slate-500 dark:border-white/12 dark:bg-[#111115] dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading requests...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-300/85 bg-white px-6 py-12 text-center dark:border-white/12 dark:bg-[#111115]">
          <Inbox className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-display text-base font-extrabold text-primary dark:text-white">
            No tutor requests found
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            New inquiries submitted from /request-tutor appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5 sm:space-y-4">
          {filtered.map((req) => {
            const statusMeta =
              STATUS_OPTIONS.find((s) => s.id === req.status) ??
              STATUS_OPTIONS[0];
            const waLink = buildDirectWhatsAppLink(req);
            const isBusy = busyId === req.id;
            const hasSavedNote = Boolean(req.adminNotes?.trim());
            const showNoteEditor = hasSavedNote || Boolean(openNotesId[req.id]);

            return (
              <article
                key={req.id}
                className="rounded-2xl border border-slate-300/85 bg-white p-4 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:p-5"
              >
                {/* Compact Header Row: Meta + Status Pill + Delete */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/85 pb-3 dark:border-white/10">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-full border border-slate-300 bg-[#f4f7fb] px-2.5 py-0.5 text-[11px] font-extrabold text-primary dark:border-white/15 dark:bg-white/10 dark:text-accent">
                      {req.referenceCode}
                    </span>
                    <span className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {formatTimestamp(req.submittedAt)}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <div className="relative">
                      <select
                        aria-label={`Change status for ${req.studentName}`}
                        disabled={isBusy}
                        value={req.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            req.id,
                            e.target.value as TutorRequestStatus
                          )
                        }
                        className={cn(
                          "h-8 appearance-none rounded-full border pl-3 pr-7 text-[11px] font-extrabold transition focus:outline-none",
                          statusMeta.badgeClass
                        )}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option
                            key={opt.id}
                            value={opt.id}
                            className="bg-white text-slate-900 dark:bg-[#141419] dark:text-white"
                          >
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 opacity-75" />
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(req)}
                      aria-label="Delete request"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300/80 text-slate-500 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:border-white/15 dark:text-slate-400 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Main Body */}
                <div className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:gap-5">
                  <div className="space-y-3 lg:col-span-7">
                    <div>
                      <h2 className="font-display text-base font-extrabold text-primary dark:text-white sm:text-lg">
                        {req.studentName}
                        {req.studentAge ? (
                          <span className="ml-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                            · Age {req.studentAge}
                          </span>
                        ) : null}
                      </h2>
                      <p className="mt-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {req.currentGrade}
                        {req.schoolCurriculum ? ` · ${req.schoolCurriculum}` : ""}
                      </p>
                    </div>

                    {/* Programs & Preferred Tutor */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {req.targetSubjects.map((subj) => (
                        <span
                          key={subj}
                          className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary dark:bg-accent/15 dark:text-accent"
                        >
                          {subj}
                        </span>
                      ))}
                      {req.preferredTutorName ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900 dark:border-accent/30 dark:bg-accent/10 dark:text-accent">
                          <UserCheck className="h-3 w-3" />
                          <span>{req.preferredTutorName}</span>
                        </span>
                      ) : null}
                    </div>

                    {req.goals ? (
                      <p className="rounded-xl border border-slate-200/90 bg-[#f8fafc] p-3 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-[#18181f] dark:text-slate-300">
                        <strong className="text-primary dark:text-white">Notes: </strong>
                        {req.goals}
                      </p>
                    ) : null}

                    {/* Compact Toggleable Coordinator Note */}
                    {showNoteEditor ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={notesDrafts[req.id] ?? ""}
                          onChange={(e) =>
                            setNotesDrafts((prev) => ({
                              ...prev,
                              [req.id]: e.target.value,
                            }))
                          }
                          placeholder="Internal note (e.g., Demo set Tue 6 PM)..."
                          className="form-field flex-1 py-2 text-xs"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveNotes(req.id)}
                          className="rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenNotesId((prev) => ({ ...prev, [req.id]: true }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-primary dark:text-slate-400 dark:hover:text-accent"
                      >
                        <StickyNote className="h-3.5 w-3.5" />
                        <span>Add internal note</span>
                      </button>
                    )}
                  </div>

                  {/* Contact & Quick Follow-Up Well */}
                  <div className="space-y-2.5 rounded-xl border border-slate-300/75 bg-[#f4f7fb] p-3.5 text-xs dark:border-white/10 dark:bg-[#18181f] lg:col-span-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-extrabold text-primary dark:text-white">
                        {req.guardianName}
                      </p>
                      <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-0">
                        {req.relation}
                      </span>
                    </div>

                    <div className="space-y-1 text-slate-700 dark:text-slate-300">
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                        <span className="truncate">{req.guardianPhone}</span>
                      </p>
                      <p className="flex items-center gap-2 break-all">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                        <span>{req.guardianEmail}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Globe className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                        <span className="truncate">
                          {req.country} · {req.timezone}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock3 className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                        <span>{req.preferredSchedule}</span>
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1.5">
                      {waLink ? (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3 text-xs font-bold text-white transition hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      ) : null}
                      <a
                        href={`mailto:${req.guardianEmail}?subject=${encodeURIComponent(
                          `Scholarlink Demo Class Request (${req.referenceCode})`
                        )}`}
                        className={cn(
                          "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200",
                          !waLink ? "col-span-2" : ""
                        )}
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Email</span>
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
