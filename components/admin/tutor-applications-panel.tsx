"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Globe2,
  Languages,
  Loader2,
  MapPin,
  MessageCircle,
  Save,
  Settings2,
  Trash2,
  UserPlus,
  Video,
  XCircle,
} from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { useAdminContext } from "@/components/admin/admin-context";
import { PORTAL_ROUTES } from "@/lib/portal-routes";
import {
  DEFAULT_TUTOR_HIRING_CONFIG,
  type TutorApplication,
  type TutorApplicationStatus,
  type TutorHiringConfig,
} from "@/lib/tutors";

interface TutorApplicationsPanelProps {
  applications: TutorApplication[];
  onChanged: () => Promise<void>;
}

const STATUS_BADGES: Record<TutorApplicationStatus, string> = {
  new: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  shortlisted: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  interviewed: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
  hired: "bg-primary text-white dark:bg-accent dark:text-primary",
  rejected: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

function sanitizeWhatsAppDigits(raw: string): string {
  return raw.replace(/[^\d]/g, "");
}

function formatDate(iso?: string | null): string {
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

export function TutorApplicationsPanel({
  applications,
  onChanged,
}: TutorApplicationsPanelProps) {
  const { notifySuccess, notifyError } = useAdminContext();

  const [statusFilter, setStatusFilter] = useState<"all" | TutorApplicationStatus>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedPageUrl, setCopiedPageUrl] = useState(false);

  // Hiring configuration settings (loaded on mount so Open/Paused pill is always accurate)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [isHiring, setIsHiring] = useState(DEFAULT_TUTOR_HIRING_CONFIG.isHiring);
  const [headline, setHeadline] = useState(DEFAULT_TUTOR_HIRING_CONFIG.headline);
  const [subjectsText, setSubjectsText] = useState(
    DEFAULT_TUTOR_HIRING_CONFIG.prioritySubjects.join(", ")
  );

  useEffect(() => {
    let cancelled = false;
    adminFetch<{ data?: TutorHiringConfig }>("/api/admin/tutor-hiring", {
      cache: "no-store",
    })
      .then((res) => {
        if (!cancelled && res.data) {
          setIsHiring(res.data.isHiring);
          setHeadline(res.data.headline);
          setSubjectsText((res.data.prioritySubjects ?? []).join(", "));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSettingsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    const map: Record<"all" | TutorApplicationStatus, number> = {
      all: applications.length,
      new: 0,
      shortlisted: 0,
      interviewed: 0,
      hired: 0,
      rejected: 0,
    };
    for (const app of applications) {
      map[app.status] = (map[app.status] ?? 0) + 1;
    }
    return map;
  }, [applications]);

  const visibleApps = useMemo(() => {
    if (statusFilter === "all") return applications;
    return applications.filter((app) => app.status === statusFilter);
  }, [applications, statusFilter]);

  const priorityPreview = useMemo(
    () =>
      subjectsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12),
    [subjectsText]
  );

  const portalUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${PORTAL_ROUTES.tutor}`
      : `https://scholarlinktutors.com${PORTAL_ROUTES.tutor}`;

  const becomeTutorUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/become-a-tutor`
      : "https://scholarlinktutors.com/become-a-tutor";

  const copyApplyPageUrl = async () => {
    try {
      await navigator.clipboard.writeText(becomeTutorUrl);
      setCopiedPageUrl(true);
      notifySuccess("Apply page link copied!");
      window.setTimeout(() => setCopiedPageUrl(false), 2000);
    } catch {
      notifyError("Could not copy automatically.");
    }
  };

  const copyEmail = async (id: string, email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedId(id);
      notifySuccess("Applicant email copied!");
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      notifyError("Could not copy email.");
    }
  };

  const saveHiringSettings = async () => {
    setSettingsSaving(true);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutor-hiring", {
        method: "POST",
        body: JSON.stringify({
          isHiring,
          headline,
          prioritySubjects: priorityPreview,
        }),
      });
      notifySuccess(
        isHiring
          ? "Hiring settings saved — /become-a-tutor is open."
          : "Hiring paused — /become-a-tutor now shows a paused notice."
      );
      setSettingsOpen(false);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to save hiring settings.");
    } finally {
      setSettingsSaving(false);
    }
  };

  const updateStatus = async (app: TutorApplication, status: TutorApplicationStatus) => {
    setBusyId(app.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutor-applications", {
        method: "PATCH",
        body: JSON.stringify({ id: app.id, status }),
      });
      await onChanged();
      notifySuccess(`${app.fullName} marked as ${status}.`);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setBusyId(null);
    }
  };

  const saveNote = async (app: TutorApplication) => {
    const noteValue = notesDrafts[app.id] ?? app.adminNotes ?? "";
    setBusyId(app.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutor-applications", {
        method: "PATCH",
        body: JSON.stringify({ id: app.id, adminNotes: noteValue }),
      });
      await onChanged();
      notifySuccess("Admin note saved.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to save note.");
    } finally {
      setBusyId(null);
    }
  };

  const onboardApplicant = async (app: TutorApplication) => {
    if (
      !window.confirm(
        `Approve and onboard ${app.fullName} as a live Scholarlink tutor? This will create their profile and link ${app.googleEmail} to the Tutor Portal.`
      )
    ) {
      return;
    }

    setBusyId(app.id);
    try {
      await adminFetch<{ ok: boolean; tutorId: string }>("/api/admin/tutor-applications", {
        method: "POST",
        body: JSON.stringify({ id: app.id, action: "onboard" }),
      });
      await onChanged();
      notifySuccess(`${app.fullName} is now a live tutor with Google Portal access!`);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to onboard applicant.");
    } finally {
      setBusyId(null);
    }
  };

  const removeApplication = async (app: TutorApplication) => {
    if (!window.confirm(`Delete application from ${app.fullName} permanently?`)) {
      return;
    }
    setBusyId(app.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutor-applications", {
        method: "DELETE",
        body: JSON.stringify({ id: app.id }),
      });
      await onChanged();
      notifySuccess("Application deleted.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to delete application.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Bar: Sub-status filters + Live Hiring Settings Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-300/80 bg-white p-3.5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none lg:flex-row lg:items-center lg:justify-between">
        <div
          data-no-swipe="true"
          className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
        >
          {(
            [
              { id: "all", label: "All" },
              { id: "new", label: "New" },
              { id: "shortlisted", label: "Shortlisted" },
              { id: "interviewed", label: "Interviewed" },
              { id: "hired", label: "Hired" },
              { id: "rejected", label: "Rejected" },
            ] as const
          ).map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:border-primary/40 dark:border-amber-100/15 dark:bg-[#1e1b16] dark:text-stone-300"
                }`}
              >
                <span>{pill.label}</span>
                <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px] leading-none dark:bg-white/10">
                  {counts[pill.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-2.5 dark:border-amber-100/10 lg:border-t-0 lg:pt-0">
          {!settingsLoading ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                isHiring
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isHiring ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span>{isHiring ? "Hiring Open" : "Hiring Paused"}</span>
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition ${
              settingsOpen
                ? "border-primary bg-primary/10 text-primary dark:border-accent dark:bg-accent/15 dark:text-accent"
                : "border-slate-200 bg-slate-50 text-primary hover:border-primary/40 dark:border-amber-100/15 dark:bg-[#1e1b16] dark:text-stone-200"
            }`}
          >
            <Settings2 className="h-3.5 w-3.5 text-accent-dark dark:text-accent" />
            <span>{settingsOpen ? "Close Settings" : "Hiring Settings"}</span>
          </button>

          <button
            type="button"
            onClick={() => void copyApplyPageUrl()}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-slate-200 px-3 text-xs font-bold text-slate-600 transition hover:text-primary dark:border-amber-100/15 dark:text-stone-300 dark:hover:text-accent"
          >
            {copiedPageUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedPageUrl ? "Copied" : "Copy Link"}</span>
          </button>

          <a
            href="/become-a-tutor"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-slate-200 px-3 text-xs font-bold text-slate-600 transition hover:text-primary dark:border-amber-100/15 dark:text-stone-300 dark:hover:text-accent"
          >
            <span>Open</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Hiring Settings & Priority Subjects Configuration Panel */}
      {settingsOpen ? (
        <div className="rounded-2xl border border-primary/20 bg-white p-4 shadow-sm dark:border-amber-300/25 dark:bg-[#161410] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold text-primary dark:text-[#f7f4ee]">
                /become-a-tutor Hiring Configuration
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-stone-400">
                Control whether new applicants can submit applications and which subjects are highlighted.
              </p>
            </div>
          </div>

          {settingsLoading ? (
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
              <span>Loading hiring settings...</span>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-amber-100/10 dark:bg-[#1e1b16]">
                <input
                  type="checkbox"
                  checked={isHiring}
                  onChange={(e) => setIsHiring(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-primary"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-primary dark:text-[#f7f4ee]">
                    Accepting New Tutor Applications
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-stone-400">
                    Uncheck to pause the application form and show a polite &ldquo;Applications Paused&rdquo; message on /become-a-tutor.
                  </p>
                </div>
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-stone-400">
                    Hiring Strip Headline
                  </label>
                  <input
                    className="form-field w-full"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Subjects We Are Hiring For"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-stone-400">
                    Subjects We Are Hiring For (comma-separated)
                  </label>
                  <input
                    className="form-field w-full"
                    value={subjectsText}
                    onChange={(e) => setSubjectsText(e.target.value)}
                    placeholder="O/A Level Chemistry, IB Maths, Female Tajweed Tutors"
                  />
                </div>
              </div>

              {priorityPreview.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
                    Preview:
                  </span>
                  {priorityPreview.map((subj) => (
                    <span
                      key={subj}
                      className="rounded-full border border-primary/15 bg-primary/5 px-2.5 py-0.5 text-[11px] font-semibold text-primary dark:border-amber-200/20 dark:bg-amber-200/10 dark:text-amber-200"
                    >
                      {subj}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-slate-300 px-4 text-xs font-bold text-slate-600 dark:border-amber-100/15 dark:text-stone-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={settingsSaving}
                  onClick={() => void saveHiringSettings()}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-accent px-5 text-xs font-extrabold text-primary transition hover:bg-accent-light disabled:opacity-60"
                >
                  {settingsSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{settingsSaving ? "Saving..." : "Save Hiring Settings"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Applications List */}
      {visibleApps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-amber-100/15 dark:bg-[#161410]">
          <Briefcase className="mx-auto h-7 w-7 text-slate-400 dark:text-stone-500" />
          <p className="mt-2 text-sm font-bold text-primary dark:text-[#f7f4ee]">
            No tutor applications in this status yet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-stone-400">
            Share <span className="font-mono font-semibold">/become-a-tutor</span> to start receiving verified applications with CVs.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleApps.map((app) => {
            const isBusy = busyId === app.id;
            const waDigits = sanitizeWhatsAppDigits(app.whatsapp);
            const languagesDisplay =
              app.languages && app.languages.length > 0
                ? app.languages.join(", ")
                : "Not specified";
            const interviewMsg = encodeURIComponent(
              `Assalam o Alaikum ${app.fullName}! Thank you for applying to teach with Scholarlink Online Tutors. We reviewed your profile and CV and would love to invite you for a brief 10-minute online demo interview. Please reply with a convenient time slot today or tomorrow.`
            );
            const welcomeMsg = encodeURIComponent(
              `Assalam o Alaikum ${app.fullName}! Welcome to Scholarlink Online Tutors! Your tutor profile is now live and linked to your Google email (${app.googleEmail}). Sign in anytime at ${portalUrl} to upload your photo or update your availability.`
            );
            const noteValue =
              notesDrafts[app.id] !== undefined ? notesDrafts[app.id] : app.adminNotes ?? "";
            const cvProxyUrl = `/api/admin/tutor-applications/${encodeURIComponent(app.id)}/cv`;

            return (
              <article
                key={app.id}
                className={`rounded-2xl border bg-white p-4 shadow-sm dark:bg-[#161410] dark:shadow-none sm:p-5 ${
                  app.status === "new"
                    ? "border-emerald-300/80 dark:border-emerald-500/40"
                    : "border-slate-300/80 dark:border-amber-100/15"
                }`}
              >
                {/* Header Row */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-primary dark:text-[#f7f4ee]">
                        {app.fullName}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${STATUS_BADGES[app.status]}`}
                      >
                        {app.status}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-600 dark:bg-white/10 dark:text-stone-300">
                        {app.gender}
                      </span>
                      {app.referredBy ? (
                        <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[10px] font-bold text-accent-dark dark:text-accent">
                          Ref: {app.referredBy}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-stone-300">
                      {app.degree}
                      {app.experienceYears !== null && app.experienceYears !== undefined
                        ? ` · ${app.experienceYears}+ yrs experience`
                        : ""}
                    </p>
                  </div>

                  {/* Stage Selector + Timestamp */}
                  <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end">
                    {app.status !== "hired" ? (
                      <select
                        aria-label={`Change status for ${app.fullName}`}
                        disabled={isBusy}
                        value={app.status}
                        onChange={(e) =>
                          void updateStatus(app, e.target.value as TutorApplicationStatus)
                        }
                        className="min-h-[36px] rounded-full border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-primary dark:border-amber-100/15 dark:bg-[#1e1b16] dark:text-[#f7f4ee]"
                      >
                        <option value="new">New</option>
                        <option value="shortlisted">Shortlisted</option>
                        <option value="interviewed">Interviewed</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    ) : null}
                    <span className="text-[11px] font-medium text-slate-400 dark:text-stone-500">
                      {formatDate(app.submittedAt)}
                    </span>
                  </div>
                </div>

                {/* Structured Contact & Details Grid (Mobile 1-col / Desktop 2-col) */}
                <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs dark:border-amber-100/10 dark:bg-[#110f0c] sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-slate-600 dark:text-stone-300">
                      <strong className="text-primary dark:text-[#f7f4ee]">Google:</strong>{" "}
                      {app.googleEmail}
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyEmail(app.id, app.googleEmail)}
                      aria-label="Copy applicant email"
                      className="shrink-0 rounded-full p-1 text-slate-400 hover:text-primary dark:hover:text-accent"
                    >
                      {copiedId === app.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="truncate text-slate-600 dark:text-stone-300">
                    <strong className="text-primary dark:text-[#f7f4ee]">WhatsApp:</strong>{" "}
                    {app.whatsapp}
                  </div>

                  {/* Prominent Comma-Separated Teaching Languages */}
                  <div className="flex items-start gap-1.5 text-slate-600 dark:text-stone-300">
                    <Languages className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-dark dark:text-accent" />
                    <span>
                      <strong className="text-primary dark:text-[#f7f4ee]">
                        Teaching Languages:
                      </strong>{" "}
                      {languagesDisplay}
                    </span>
                  </div>

                  {app.cityCountry || app.timezone ? (
                    <div className="flex items-start gap-1.5 text-slate-600 dark:text-stone-300">
                      {app.cityCountry ? (
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <Globe2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate">
                        {app.cityCountry || "Location N/A"}
                        {app.timezone ? ` (${app.timezone})` : ""}
                      </span>
                    </div>
                  ) : null}

                  {app.availability ? (
                    <div className="flex items-start gap-1.5 text-slate-600 dark:text-stone-300 sm:col-span-2">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>
                        <strong className="text-primary dark:text-[#f7f4ee]">Availability:</strong>{" "}
                        {app.availability}
                      </span>
                    </div>
                  ) : null}
                </div>

                {/* Subjects (plus legacy curricula if present on older submissions) */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {app.subjects.map((subj) => (
                    <span
                      key={subj}
                      className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary dark:bg-amber-200/10 dark:text-amber-200"
                    >
                      {subj}
                    </span>
                  ))}
                  {app.curricula?.length
                    ? app.curricula.map((cur) => (
                        <span
                          key={cur}
                          className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-amber-100/10 dark:bg-[#1e1b16] dark:text-stone-400"
                        >
                          {cur}
                        </span>
                      ))
                    : null}
                </div>

                {/* Bio */}
                <p className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700 dark:border-amber-100/10 dark:bg-[#110f0c] dark:text-stone-300">
                  {app.bio}
                </p>

                {/* Prominent CV / Resume + Demo Video Attachments */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {app.resumeUrl ? (
                    <a
                      href={cvProxyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-3.5 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary hover:text-white dark:border-amber-300/35 dark:bg-amber-300/10 dark:text-amber-200 dark:hover:bg-accent dark:hover:text-primary"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" />
                      <span className="max-w-[200px] truncate">
                        {app.resumeFileName ? `CV: ${app.resumeFileName}` : "View CV / Resume"}
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-75" />
                    </a>
                  ) : (
                    <span className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-dashed border-slate-300 px-3 text-[11px] font-semibold text-slate-400 dark:border-amber-100/15 dark:text-stone-500">
                      <FileText className="h-3.5 w-3.5" />
                      <span>No CV attached (legacy)</span>
                    </span>
                  )}

                  {app.demoVideoUrl ? (
                    <a
                      href={app.demoVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 text-xs font-bold text-primary transition hover:border-primary dark:border-amber-100/15 dark:bg-[#1e1b16] dark:text-stone-200 dark:hover:border-accent"
                    >
                      <Video className="h-3.5 w-3.5 shrink-0 text-accent-dark dark:text-accent" />
                      <span>Demo Video</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-75" />
                    </a>
                  ) : null}
                </div>

                {/* Internal Admin Notes */}
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={noteValue}
                    onChange={(e) =>
                      setNotesDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))
                    }
                    placeholder="Private interview notes..."
                    className="form-field flex-1 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void saveNote(app)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-slate-300 px-3.5 text-xs font-bold text-primary transition hover:border-primary/40 disabled:opacity-50 dark:border-amber-100/15 dark:text-stone-200"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </button>
                </div>

                {/* Mobile & Desktop Action Footer */}
                <div className="mt-4 flex flex-col gap-2 border-t border-slate-200/70 pt-3.5 dark:border-amber-100/10 sm:flex-row sm:flex-wrap sm:items-center">
                  <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center">
                    {app.status !== "hired" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void onboardApplicant(app)}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Approve &amp; Onboard</span>
                      </button>
                    ) : (
                      <span className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-emerald-50 px-4 text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Onboarded &amp; Live</span>
                      </span>
                    )}

                    {waDigits ? (
                      <a
                        href={`https://wa.me/${waDigits}?text=${
                          app.status === "hired" ? welcomeMsg : interviewMsg
                        }`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-300"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>
                          {app.status === "hired" ? "WhatsApp Welcome" : "WhatsApp Interview"}
                        </span>
                      </a>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-end gap-2 sm:ml-auto">
                    {app.status !== "hired" && app.status !== "rejected" ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void updateStatus(app, "rejected")}
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-full border border-slate-300 px-3.5 text-xs font-bold text-slate-600 hover:border-red-300 hover:text-red-600 disabled:opacity-50 dark:border-amber-100/15 dark:text-stone-300 sm:flex-none"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void removeApplication(app)}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-full border border-red-200 px-3.5 text-xs font-bold text-red-700 disabled:opacity-50 dark:border-red-500/35 dark:text-red-300 sm:flex-none"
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
  );
}
