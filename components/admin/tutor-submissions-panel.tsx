"use client";

import Image from "next/image";
import { CheckCircle2, Link2, Trash2, XCircle } from "lucide-react";
import type { TutorMember, TutorSubmission } from "@/lib/tutors";

interface TutorSubmissionsPanelProps {
  pendingSubmissions: TutorSubmission[];
  historySubmissions: TutorSubmission[];
  tutorsById: Map<string, TutorMember>;
  busyId: string | null;
  onOpenPortal: () => void;
  onApproveDirect: (submission: TutorSubmission) => void;
  onEditAndApprove: (submission: TutorSubmission) => void;
  onReject: (submission: TutorSubmission) => void;
  onDeleteHistory: (submission: TutorSubmission) => void;
}

function formatSubmissionDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(parsed));
}

function buildDiffRows(
  submission: TutorSubmission,
  existing?: TutorMember | null
): Array<{ label: string; before: string; after: string }> {
  const p = submission.proposed;
  const fields: Array<{ label: string; before: string; after: string }> = [
    { label: "Name", before: existing?.name?.trim() || "—", after: p.name?.trim() || "—" },
    { label: "Role", before: existing?.role?.trim() || "—", after: p.role?.trim() || "—" },
    {
      label: "Qualification",
      before: existing?.degree?.trim() || "—",
      after: p.degree?.trim() || "—",
    },
    {
      label: "Experience",
      before: existing?.experienceYears ? `${existing.experienceYears} yrs` : "—",
      after: p.experienceYears ? `${p.experienceYears} yrs` : "—",
    },
    {
      label: "Subjects",
      before: (existing?.expertise ?? []).join(", ") || "—",
      after: (p.expertise ?? []).join(", ") || "—",
    },
    {
      label: "Languages",
      before: (existing?.languages ?? []).join(", ") || "—",
      after: (p.languages ?? []).join(", ") || "—",
    },
    { label: "Mode", before: existing?.teachingMode || "—", after: p.teachingMode || "—" },
    {
      label: "Availability",
      before: existing?.availability?.trim() || "—",
      after: p.availability?.trim() || "—",
    },
    { label: "Bio", before: existing?.bio?.trim() || "—", after: p.bio?.trim() || "—" },
    { label: "Email", before: existing?.email?.trim() || "—", after: p.email?.trim() || "—" },
    { label: "Phone", before: existing?.phone?.trim() || "—", after: p.phone?.trim() || "—" },
  ];

  if (submission.submissionType === "new" || !existing) {
    return fields.filter((row) => row.after !== "—");
  }

  return fields.filter((row) => row.before !== row.after);
}

export function TutorSubmissionsPanel({
  pendingSubmissions,
  historySubmissions,
  tutorsById,
  busyId,
  onOpenPortal,
  onApproveDirect,
  onEditAndApprove,
  onReject,
  onDeleteHistory,
}: TutorSubmissionsPanelProps) {
  return (
    <div className="space-y-4">
      {pendingSubmissions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-white/15 dark:bg-[#111115]">
          <p className="text-sm font-bold text-primary dark:text-white">
            No pending tutor profile updates right now.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Register a tutor&apos;s Google email on their profile, then share the Tutor Portal link so they can submit updates anytime.
          </p>
          <button
            type="button"
            onClick={onOpenPortal}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white dark:bg-accent dark:text-primary"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Open Tutor Portal Link</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {pendingSubmissions.map((sub) => {
            const targetId = sub.targetTutorId ?? sub.targetFacultyId ?? null;
            const targetName = sub.targetTutorName ?? sub.targetFacultyName ?? null;
            const existing = targetId ? tutorsById.get(targetId) ?? null : null;
            const diffRows = buildDiffRows(sub, existing);
            const photoChanged = (sub.proposed.image ?? "") !== (existing?.image ?? "");
            const isBusy = busyId === sub.id;

            return (
              <article
                key={sub.id}
                className="rounded-2xl border border-amber-300/80 bg-white p-4 shadow-sm dark:border-amber-500/35 dark:bg-[#111115] sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-amber-300 dark:ring-amber-500/50">
                      <Image
                        src={
                          sub.proposed.image ||
                          (sub.proposed.gender === "male"
                            ? "/assets/placeholders/tutor-male.svg"
                            : "/assets/placeholders/tutor-female.svg")
                        }
                        alt={sub.proposed.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-extrabold text-primary dark:text-white">
                          {sub.proposed.name}
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            sub.submissionType === "new"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
                          }`}
                        >
                          {sub.submissionType === "new" ? "New Profile" : "Profile Update"}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-accent-dark dark:text-accent">
                        {sub.proposed.role}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Submitted {formatSubmissionDate(sub.submittedAt)}
                        {targetName ? ` · Updating ${targetName}` : ""}
                        {sub.submitterEmail ? ` · Google: ${sub.submitterEmail}` : ""}
                      </p>
                    </div>
                  </div>
                </div>

                {sub.submitterNote ? (
                  <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-white/10 dark:bg-[#09090b] dark:text-slate-300">
                    <span className="font-bold text-primary dark:text-white">Tutor note: </span>
                    {sub.submitterNote}
                  </div>
                ) : null}

                {photoChanged ? (
                  <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs dark:border-white/10 dark:bg-[#09090b]">
                    <span className="font-bold text-slate-600 dark:text-slate-300">
                      New photo uploaded
                    </span>
                    {existing?.image ? (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        (replaces current avatar)
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {diffRows.length > 0 ? (
                  <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/60 text-xs dark:divide-white/5 dark:border-white/10 dark:bg-[#09090b]">
                    {diffRows.map((row) => (
                      <div
                        key={row.label}
                        className="grid grid-cols-1 gap-1 px-3 py-2 sm:grid-cols-[110px_1fr]"
                      >
                        <span className="font-bold text-slate-500 dark:text-slate-400">
                          {row.label}
                        </span>
                        <div className="space-y-0.5">
                          {sub.submissionType === "update" && existing ? (
                            <p className="text-[11px] text-slate-400 line-through dark:text-slate-500">
                              {row.before}
                            </p>
                          ) : null}
                          <p className="font-semibold text-primary dark:text-white">
                            {row.after}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    No text field differences detected.
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onApproveDirect(sub)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve &amp; Apply</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onEditAndApprove(sub)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-primary transition hover:border-primary/40 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-white"
                  >
                    <span>Edit &amp; Approve</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onReject(sub)}
                    className="ml-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-red-200 px-3.5 text-xs font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-500/35 dark:text-red-300 dark:hover:bg-red-500/10"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {historySubmissions.length > 0 ? (
        <div className="space-y-2 pt-2">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            Recent Reviewed Submissions
          </h2>
          <div className="divide-y divide-slate-200/70 rounded-2xl border border-slate-200/90 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#111115]">
            {historySubmissions.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-primary dark:text-white">
                      {sub.proposed.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        sub.status === "approved"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                          : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                      }`}
                    >
                      {sub.status}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {sub.submissionType === "new" ? "New profile" : "Profile update"} ·{" "}
                    {formatSubmissionDate(sub.reviewedAt || sub.submittedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === sub.id}
                  onClick={() => onDeleteHistory(sub)}
                  aria-label="Remove history item"
                  className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-white/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
