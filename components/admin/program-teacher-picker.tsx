"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Check, Search, Users, X } from "lucide-react";
import {
  getTutorImage,
  getTutorName,
  getTutorRole,
  type TutorMember,
} from "@/lib/tutors";
import { cn } from "@/lib/utils";

interface ProgramTeacherPickerProps {
  selectedTutorIds: string[];
  availableTutors: TutorMember[];
  onChange: (nextTutorIds: string[]) => void;
}

export function ProgramTeacherPicker({
  selectedTutorIds,
  availableTutors,
  onChange,
}: ProgramTeacherPickerProps) {
  const [tutorQuery, setTutorQuery] = useState("");

  const safeSelectedIds = useMemo(
    () => (Array.isArray(selectedTutorIds) ? selectedTutorIds : []),
    [selectedTutorIds]
  );

  const tutorById = useMemo(
    () => new Map(availableTutors.map((t) => [t.id, t])),
    [availableTutors]
  );

  const selectedTutors = useMemo(
    () =>
      safeSelectedIds
        .map((id) => tutorById.get(id))
        .filter((t): t is TutorMember => Boolean(t)),
    [safeSelectedIds, tutorById]
  );

  const filteredTutors = useMemo(() => {
    const q = tutorQuery.trim().toLowerCase();
    if (!q) {
      return availableTutors;
    }
    return availableTutors.filter((t) =>
      `${getTutorName(t)} ${getTutorRole(t)}`.toLowerCase().includes(q)
    );
  }, [availableTutors, tutorQuery]);

  const toggleTutorAssignment = (tutorId: string) => {
    const exists = safeSelectedIds.includes(tutorId);
    onChange(
      exists
        ? safeSelectedIds.filter((id) => id !== tutorId)
        : [...safeSelectedIds, tutorId]
    );
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-[#141419]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <Users className="h-3.5 w-3.5 text-primary dark:text-accent" />
            <span>Assigned Teachers ({selectedTutors.length})</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Only teachers selected here will appear on this program. Leave empty to hide teachers.
          </p>
        </div>
        {selectedTutors.length > 0 ? (
          <button
            type="button"
            onClick={() => onChange([])}
            className="shrink-0 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 transition hover:border-red-400 hover:text-red-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
          >
            Clear All
          </button>
        ) : null}
      </div>

      {selectedTutors.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selectedTutors.map((tutor) => (
            <span
              key={`sel-${tutor.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-white py-1 pl-1 pr-2 text-xs font-bold text-primary dark:border-accent/35 dark:bg-[#111115] dark:text-white"
            >
              <span className="relative h-5 w-5 overflow-hidden rounded-full">
                <Image
                  src={getTutorImage(tutor)}
                  alt={getTutorName(tutor)}
                  fill
                  sizes="20px"
                  className="object-cover"
                />
              </span>
              <span className="max-w-[140px] truncate">{getTutorName(tutor)}</span>
              <button
                type="button"
                onClick={() => toggleTutorAssignment(tutor.id)}
                aria-label={`Remove ${getTutorName(tutor)}`}
                className="flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/20 dark:hover:text-red-300"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {availableTutors.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-xs text-slate-500 dark:border-white/15 dark:text-slate-400">
          No active teachers found. Add tutors in the Tutors tab first.
        </p>
      ) : (
        <div className="space-y-2">
          {availableTutors.length > 5 ? (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                className="form-field w-full py-1.5 pl-8 text-xs"
                placeholder="Search teachers by name or subject..."
                value={tutorQuery}
                onChange={(e) => setTutorQuery(e.target.value)}
              />
            </div>
          ) : null}

          <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
            {filteredTutors.map((tutor) => {
              const isSelected = safeSelectedIds.includes(tutor.id);
              return (
                <button
                  key={tutor.id}
                  type="button"
                  onClick={() => toggleTutorAssignment(tutor.id)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition",
                    isSelected
                      ? "border-primary bg-primary/[0.06] ring-1 ring-primary/25 dark:border-accent dark:bg-accent/15 dark:ring-accent/30"
                      : "border-slate-200 bg-white hover:border-primary/35 dark:border-white/10 dark:bg-[#111115] dark:hover:border-white/25"
                  )}
                >
                  <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full ring-1 ring-slate-200 dark:ring-white/15">
                    <Image
                      src={getTutorImage(tutor)}
                      alt={getTutorName(tutor)}
                      fill
                      sizes="28px"
                      className="object-cover"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-primary dark:text-white">
                      {getTutorName(tutor)}
                    </span>
                    <span className="block truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {getTutorRole(tutor)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                      isSelected
                        ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                        : "border-slate-300 dark:border-white/20"
                    )}
                  >
                    {isSelected ? <Check className="h-2.5 w-2.5" /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
