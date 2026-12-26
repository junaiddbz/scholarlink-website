"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Link2, MessageCircle, X } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { useAdminContext } from "@/components/admin/admin-context";
import type { Program } from "@/lib/programs";
import type { ReviewInvite } from "@/lib/reviews";
import { getTutorName, type TutorMember } from "@/lib/tutors";

interface ReviewInvitesPanelProps {
  courses: Program[];
  tutors: TutorMember[];
  onClose: () => void;
}

export function ReviewInvitesPanel({
  courses,
  tutors,
  onClose,
}: ReviewInvitesPanelProps) {
  const { notifySuccess, notifyError } = useAdminContext();

  const [invites, setInvites] = useState<ReviewInvite[]>([]);
  const [inviteNote, setInviteNote] = useState("");
  const [inviteCourseId, setInviteCourseId] = useState("");
  const [inviteTeacherId, setInviteTeacherId] = useState("");
  const [inviteRole, setInviteRole] = useState<"" | "Parent" | "Student">("Parent");
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [latestInviteUrl, setLatestInviteUrl] = useState("");
  const [copiedToken, setCopiedToken] = useState("");

  const loadInvites = useCallback(async () => {
    try {
      const json = await adminFetch<{ data: ReviewInvite[] }>("/api/admin/review-invites", {
        cache: "no-store",
      });
      setInvites(json.data ?? []);
    } catch {
      // Ignore transient invite load errors
    }
  }, []);

  useEffect(() => {
    void loadInvites();
  }, [loadInvites]);

  const buildInviteUrl = (token: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://scholarlinktutors.com";
    return `${origin}/leave-review?invite=${encodeURIComponent(token)}`;
  };

  const handleGenerateInvite = async () => {
    setCreatingInvite(true);
    try {
      const courseObj = courses.find((c) => c.id === inviteCourseId) ?? null;
      const teacherObj = tutors.find((m) => m.id === inviteTeacherId) ?? null;

      const res = await adminFetch<{ ok: boolean; invite: ReviewInvite }>(
        "/api/admin/review-invites",
        {
          method: "POST",
          body: JSON.stringify({
            note: inviteNote.trim() || null,
            courseId: courseObj?.id ?? null,
            courseTitle: courseObj?.title ?? null,
            teacherId: teacherObj?.id ?? null,
            teacherName: teacherObj ? getTutorName(teacherObj) : null,
            expectedRole: inviteRole || null,
            expiresInDays: 14,
          }),
        }
      );

      setLatestInviteUrl(buildInviteUrl(res.invite.token));
      setInviteNote("");
      await loadInvites();
      notifySuccess("Single-use family invite link created!");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to create invite link.");
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleCopyInvite = async (token: string) => {
    const url = buildInviteUrl(token);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedToken(token);
      window.setTimeout(() => setCopiedToken(""), 2200);
      notifySuccess("Invite link copied to clipboard.");
    } catch {
      notifyError("Could not copy to clipboard.");
    }
  };

  const handleRevokeInvite = async (token: string) => {
    if (!window.confirm("Revoke this unused invite link?")) {
      return;
    }
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/review-invites", {
        method: "DELETE",
        body: JSON.stringify({ token }),
      });
      await loadInvites();
      notifySuccess("Invite link revoked.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to revoke invite.");
    }
  };

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm dark:border-emerald-500/30 dark:bg-[#111115] sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            Private Family Invite Link (Single-Use • 14 Days)
          </p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            Any Course, Teacher, or Role selected here is <strong>locked on the form</strong> so it cannot be changed.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close invite generator"
          className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <input
          className="form-field w-full"
          placeholder="Internal note (e.g. Ayesha's Mom)"
          value={inviteNote}
          onChange={(e) => setInviteNote(e.target.value)}
        />
        <select
          className="form-field w-full"
          value={inviteRole}
          onChange={(e) => setInviteRole(e.target.value as "" | "Parent" | "Student")}
        >
          <option value="">Role: Parent or Student</option>
          <option value="Parent">Lock Role: Parent</option>
          <option value="Student">Lock Role: Student</option>
        </select>
        <select
          className="form-field w-full"
          value={inviteCourseId}
          onChange={(e) => setInviteCourseId(e.target.value)}
        >
          <option value="">Lock Course (optional)</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>
        <select
          className="form-field w-full"
          value={inviteTeacherId}
          onChange={(e) => setInviteTeacherId(e.target.value)}
        >
          <option value="">Lock Teacher (optional)</option>
          {tutors.map((member) => (
            <option key={member.id} value={member.id}>
              {getTutorName(member)}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={creatingInvite}
          onClick={() => void handleGenerateInvite()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          <Link2 className="h-3.5 w-3.5" />
          <span>{creatingInvite ? "Generating..." : "Generate Invite Link"}</span>
        </button>

        {latestInviteUrl ? (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs dark:border-emerald-500/30 dark:bg-[#09090b]">
            <code className="max-w-[180px] truncate text-[11px] text-primary dark:text-slate-200 sm:max-w-xs">
              {latestInviteUrl}
            </code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(latestInviteUrl);
                  setCopiedToken("latest");
                  window.setTimeout(() => setCopiedToken(""), 2200);
                  notifySuccess("Invite link copied.");
                } catch {
                  // Ignore
                }
              }}
              className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white dark:bg-accent dark:text-primary"
            >
              <Copy className="h-3 w-3" />
              <span>{copiedToken === "latest" ? "Copied" : "Copy"}</span>
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Assalam-o-Alaikum! We'd love to hear your honest feedback on your classes with Scholarlink Online Tutors. Please use your private review link (takes under 1 minute): ${latestInviteUrl}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3 w-3" />
              <span>WhatsApp</span>
            </a>
          </div>
        ) : null}
      </div>

      {invites.length > 0 ? (
        <div className="mt-4 border-t border-slate-200/80 pt-3 dark:border-white/10">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Recent Invites ({invites.length})
          </p>
          <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
            {invites.map((inv) => {
              const isExpired =
                !inv.usedAt && Date.now() > (Date.parse(inv.expiresAt) || 0);
              return (
                <div
                  key={inv.token}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#09090b]"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        inv.usedAt
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : isExpired
                          ? "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-400"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {inv.usedAt ? "Used" : isExpired ? "Expired" : "Active"}
                    </span>
                    <span className="truncate font-bold text-primary dark:text-white">
                      {inv.note || inv.courseTitle || `Invite #${inv.token.slice(0, 6)}`}
                    </span>
                  </div>

                  {!inv.usedAt && !isExpired ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyInvite(inv.token)}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                      >
                        {copiedToken === inv.token ? "Copied" : "Copy"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRevokeInvite(inv.token)}
                        className="rounded-full border border-red-200 px-2.5 py-1 text-[11px] font-bold text-red-600 dark:border-red-500/30 dark:text-red-400"
                      >
                        Revoke
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
