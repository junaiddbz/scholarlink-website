"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import {
  CUSTOM_FIELD_ICON_OPTIONS,
  getCustomFieldIcon,
  PROGRAM_ICON_OPTIONS,
} from "@/lib/program-themes";
import {
  ALL_BOARDS_TAG,
  buildAvailableProgramPreviewSpecs,
  CURRICULUM_TAG_OPTIONS,
  DEFAULT_PRIMARY_WA_NUMBER,
  DEFAULT_SECONDARY_WA_NUMBER,
  extractWhatsappDigits,
  inferCategoryProgramType,
  inferProgramType,
  type CustomFieldIconKey,
  type Program,
  type ProgramCategory,
  type ProgramCategoryMeta,
  type ProgramCustomField,
  type ProgramIconKey,
} from "@/lib/programs";
import type { TutorMember } from "@/lib/tutors";
import { cn } from "@/lib/utils";
import { ProgramPdfUploader } from "@/components/admin/program-pdf-uploader";
import { ProgramTeacherPicker } from "@/components/admin/program-teacher-picker";
import { AdminDrawerSection } from "@/components/admin/admin-editor-drawer";

export interface ProgramEditorDraft {
  id: string;
  title: string;
  description: string;
  level: string;
  category: ProgramCategory;
  subcategory: string;
  curricula: string[];
  icon: ProgramIconKey;
  contactNumber: string;
  duration: string;
  prerequisites: string;
  classFormat: string;
  targetAudience: string;
  customFields: ProgramCustomField[];
  cardPreviewSpecs: string[];
  highlights: string[];
  tutorIds: string[];
  planPdfUrl: string;
  planPdfPublicId: string;
  planPdfName: string;
  planPdfSizeBytes?: number;
  planPdfLabel: string;
  isDraft: boolean;
  isArchived: boolean;
}

export const EMPTY_PROGRAM_EDITOR_DRAFT: ProgramEditorDraft = {
  id: "",
  title: "",
  description: "",
  level: "All Levels",
  category: "academic",
  subcategory: "",
  curricula: [],
  icon: "book",
  contactNumber: DEFAULT_PRIMARY_WA_NUMBER,
  duration: "",
  prerequisites: "",
  classFormat: "1-on-1 & Small Group",
  targetAudience: "",
  customFields: [],
  cardPreviewSpecs: [],
  highlights: [],
  tutorIds: [],
  planPdfUrl: "",
  planPdfPublicId: "",
  planPdfName: "",
  planPdfSizeBytes: undefined,
  planPdfLabel: "",
  isDraft: false,
  isArchived: false,
};

export function draftFromProgram(program: Program): ProgramEditorDraft {
  return {
    id: program.id,
    title: program.title,
    description: program.description,
    level: program.level,
    category: program.category,
    subcategory: program.subcategory,
    curricula: program.curricula ? [...program.curricula] : [],
    icon: program.icon,
    contactNumber: extractWhatsappDigits(program.link),
    duration: program.duration ?? "",
    prerequisites: program.prerequisites ?? "",
    classFormat: program.classFormat ?? "1-on-1 & Small Group",
    targetAudience: program.targetAudience ?? "",
    customFields: program.customFields ? [...program.customFields] : [],
    cardPreviewSpecs: program.cardPreviewSpecs ? [...program.cardPreviewSpecs] : [],
    highlights: program.highlights ? [...program.highlights] : [],
    tutorIds: program.tutorIds ? [...program.tutorIds] : [],
    planPdfUrl: program.planPdfUrl ?? "",
    planPdfPublicId: program.planPdfPublicId ?? "",
    planPdfName: program.planPdfName ?? "",
    planPdfSizeBytes: program.planPdfSizeBytes,
    planPdfLabel: program.planPdfLabel ?? "",
    isDraft: Boolean(program.isDraft),
    isArchived: program.isArchived ?? false,
  };
}

const FORMAT_PRESETS = [
  "1-on-1 & Small Group",
  "1-on-1 Live Only",
  "Small Group Batches",
];

const CUSTOM_FIELD_TEMPLATES: Array<{
  name: string;
  fields: ProgramCustomField[];
}> = [
  {
    name: "IELTS",
    fields: [
      { label: "Target Band", value: "Band 7.0 – 8.5+", icon: "award" },
      { label: "Mock Tests", value: "4 Full Timed Mocks Included", icon: "file" },
      { label: "Writing Feedback", value: "Task 1 & 2 Rubric Scoring", icon: "check" },
      { label: "Exam Body", value: "British Council & IDP", icon: "globe" },
    ],
  },
  {
    name: "O/A Levels",
    fields: [
      { label: "Exam Boards", value: "Cambridge (CAIE) · Edexcel · IB", icon: "graduation" },
      { label: "Past Papers", value: "10-Year Topical & Yearly Drilling", icon: "file" },
    ],
  },
  {
    name: "Quran",
    fields: [
      { label: "Tutor Option", value: "Male & Female Tutors Available", icon: "users" },
      { label: "Recitation Focus", value: "Makharij & Tajweed Rules", icon: "book" },
    ],
  },
  {
    name: "Coding",
    fields: [
      { label: "Tools Used", value: "Python 3 · VS Code · GitHub", icon: "book" },
      { label: "Projects", value: "3 Guided Portfolio Mini-Projects", icon: "target" },
    ],
  },
];

interface ProgramEditorFieldsProps {
  form: ProgramEditorDraft;
  setForm: React.Dispatch<React.SetStateAction<ProgramEditorDraft>>;
  categories: ProgramCategoryMeta[];
  availableTutors: TutorMember[];
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
}

export function ProgramEditorFields({
  form,
  setForm,
  categories,
  availableTutors,
  onNotifySuccess,
  onNotifyError,
}: ProgramEditorFieldsProps) {
  const academicCategoryId = useMemo(
    () =>
      categories.find((cat) => inferCategoryProgramType(cat) === "tutoring")?.id ??
      "academic",
    [categories]
  );

  const courseCategories = useMemo(
    () => categories.filter((cat) => inferCategoryProgramType(cat) === "course"),
    [categories]
  );

  const selectedCategoryMeta = useMemo(
    () => categories.find((c) => c.id === form.category),
    [categories, form.category]
  );

  const effectiveProgramType = inferProgramType(
    {
      id: form.id || "draft",
      title: form.title,
      category: form.category,
      subcategory: form.subcategory,
    },
    selectedCategoryMeta
  );

  const handleSelectSection = (section: "tutoring" | "course") => {
    if (section === "tutoring") {
      setForm((prev) => ({ ...prev, category: academicCategoryId }));
      return;
    }
    const alreadyCourseCat = courseCategories.some((c) => c.id === form.category);
    if (!alreadyCourseCat) {
      const firstCourseCat = courseCategories[0]?.id ?? "computer";
      setForm((prev) => ({ ...prev, category: firstCourseCat }));
    }
  };

  const selectedCurricula = useMemo(
    () => (Array.isArray(form.curricula) ? form.curricula : []),
    [form.curricula]
  );

  const availablePreviewSpecs = useMemo(
    () =>
      buildAvailableProgramPreviewSpecs(
        {
          id: form.id || "draft",
          title: form.title,
          category: form.category,
          subcategory: form.subcategory,
          curricula: form.curricula,
          level: form.level,
          duration: form.duration,
          classFormat: form.classFormat,
          targetAudience: form.targetAudience,
          customFields: form.customFields,
        },
        selectedCategoryMeta
      ),
    [
      form.category,
      form.classFormat,
      form.curricula,
      form.customFields,
      form.duration,
      form.id,
      form.level,
      form.subcategory,
      form.targetAudience,
      form.title,
      selectedCategoryMeta,
    ]
  );

  const selectedPreviewSpecs = useMemo(() => {
    const validKeys = new Set(availablePreviewSpecs.map((item) => item.key));
    return (Array.isArray(form.cardPreviewSpecs) ? form.cardPreviewSpecs : []).filter(
      (key) => validKeys.has(key)
    );
  }, [availablePreviewSpecs, form.cardPreviewSpecs]);

  const togglePreviewSpec = (key: string) => {
    setForm((prev) => {
      const validKeys = new Set(availablePreviewSpecs.map((item) => item.key));
      const current = (
        Array.isArray(prev.cardPreviewSpecs) ? prev.cardPreviewSpecs : []
      ).filter((k) => validKeys.has(k));

      if (current.includes(key)) {
        return {
          ...prev,
          cardPreviewSpecs: current.filter((k) => k !== key),
        };
      }

      if (current.length >= 2) {
        return {
          ...prev,
          cardPreviewSpecs: [current[1], key],
        };
      }

      return {
        ...prev,
        cardPreviewSpecs: [...current, key],
      };
    });
  };

  const isAllBoardsSelected =
    selectedCurricula.length === 0 ||
    selectedCurricula.includes(ALL_BOARDS_TAG);

  const selectAllBoards = () => {
    setForm((prev) => ({
      ...prev,
      curricula: [ALL_BOARDS_TAG],
    }));
  };

  const toggleCurriculum = (tag: string) => {
    setForm((prev) => {
      const current = (Array.isArray(prev.curricula) ? prev.curricula : []).filter(
        (item) => item !== ALL_BOARDS_TAG
      );
      const exists = current.includes(tag);
      const next = exists
        ? current.filter((item) => item !== tag)
        : [...current, tag];
      return {
        ...prev,
        curricula: next,
      };
    });
  };

  const addCustomField = (label = "", value = "") => {
    setForm((prev) => {
      if (prev.customFields.length >= 12) return prev;
      return { ...prev, customFields: [...prev.customFields, { label, value }] };
    });
  };

  const applyCustomTemplate = (fields: ProgramCustomField[]) => {
    setForm((prev) => {
      const existingLabels = new Set(
        prev.customFields.map((f) => f.label.trim().toLowerCase())
      );
      const merged = [
        ...prev.customFields,
        ...fields.filter((f) => !existingLabels.has(f.label.toLowerCase())),
      ].slice(0, 12);
      return { ...prev, customFields: merged };
    });
  };

  const [openIconRowIdx, setOpenIconRowIdx] = useState<number | null>(null);

  const updateCustomField = (
    idx: number,
    key: "label" | "value",
    val: string
  ) => {
    setForm((prev) => {
      const copy = [...prev.customFields];
      copy[idx] = { ...copy[idx], [key]: val };
      return { ...prev, customFields: copy };
    });
  };

  const updateCustomFieldIcon = (idx: number, icon: CustomFieldIconKey) => {
    setForm((prev) => {
      const copy = [...prev.customFields];
      copy[idx] = { ...copy[idx], icon };
      return { ...prev, customFields: copy };
    });
    setOpenIconRowIdx(null);
  };

  const moveCustomField = (idx: number, delta: -1 | 1) => {
    setForm((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.customFields.length) return prev;
      const copy = [...prev.customFields];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return { ...prev, customFields: copy };
    });
  };

  const removeCustomField = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      customFields: prev.customFields.filter((_, i) => i !== idx),
    }));
  };

  const addHighlight = () => {
    setForm((prev) => {
      if (prev.highlights.length >= 6) return prev;
      return { ...prev, highlights: [...prev.highlights, ""] };
    });
  };

  const updateHighlight = (idx: number, val: string) => {
    setForm((prev) => {
      const copy = [...prev.highlights];
      copy[idx] = val;
      return { ...prev, highlights: copy };
    });
  };

  const removeHighlight = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="space-y-4">
      {/* Section 1: Core Details (Always open, fast entry) */}
      <div className="space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
          Core Program Details
        </p>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Program Title *
          </label>
          <input
            className="form-field w-full"
            placeholder="e.g., IELTS Preparation"
            value={form.title}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, title: e.target.value }))
            }
          />
        </div>

        {/* 2-Way Destination Selector: Academic Tutoring vs. Course */}
        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Destination Section *
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSelectSection("tutoring")}
              className={cn(
                "rounded-xl border px-3 py-2.5 text-left transition",
                effectiveProgramType === "tutoring"
                  ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                  : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-primary/40 dark:border-white/15 dark:bg-[#141419] dark:text-slate-200"
              )}
            >
              <span className="block text-xs font-extrabold">
                Academic Tutoring
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-[10px] font-medium",
                  effectiveProgramType === "tutoring"
                    ? "text-white/80 dark:text-primary/80"
                    : "text-slate-500 dark:text-slate-400"
                )}
              >
                Shown on /academic-tutoring
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSection("course")}
              className={cn(
                "rounded-xl border px-3 py-2.5 text-left transition",
                effectiveProgramType === "course"
                  ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                  : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-primary/40 dark:border-white/15 dark:bg-[#141419] dark:text-slate-200"
              )}
            >
              <span className="block text-xs font-extrabold">Course</span>
              <span
                className={cn(
                  "mt-0.5 block text-[10px] font-medium",
                  effectiveProgramType === "course"
                    ? "text-white/80 dark:text-primary/80"
                    : "text-slate-500 dark:text-slate-400"
                )}
              >
                Shown on /courses under a category
              </span>
            </button>
          </div>
        </div>

        <div
          className={cn(
            "grid grid-cols-1 gap-3",
            effectiveProgramType === "course" ? "sm:grid-cols-2" : ""
          )}
        >
          {effectiveProgramType === "course" ? (
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Course Category *
              </label>
              <select
                className="form-field w-full"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
              >
                {courseCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {effectiveProgramType === "tutoring"
                ? "Subject Group / Subcategory *"
                : "Subcategory *"}
            </label>
            <input
              className="form-field w-full"
              placeholder={
                effectiveProgramType === "tutoring"
                  ? "e.g., Sciences, Mathematics, Humanities"
                  : "e.g., Programming, IELTS, Quran, Design"
              }
              value={form.subcategory}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, subcategory: e.target.value }))
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {effectiveProgramType === "tutoring"
                ? "Grade / Level *"
                : "Skill Level *"}
            </label>
            <input
              className="form-field w-full"
              placeholder="e.g., All Levels / Intermediate to Advanced"
              value={form.level}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, level: e.target.value }))
              }
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {effectiveProgramType === "tutoring"
                ? "Schedule (Optional)"
                : "Duration (Optional)"}
            </label>
            <input
              className="form-field w-full"
              placeholder={
                effectiveProgramType === "tutoring"
                  ? "e.g., Flexible Weekly Schedule / 3 classes per week"
                  : "e.g., 8-10 weeks"
              }
              value={form.duration}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, duration: e.target.value }))
              }
            />
          </div>
        </div>

        {/* Academic Tutoring Boards & Levels (only shown when Category is Academic Tutoring) */}
        {effectiveProgramType === "tutoring" ? (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 p-3 dark:border-white/10 dark:bg-[#141419]">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Boards &amp; Levels{" "}
              <span className="font-semibold normal-case text-slate-500 dark:text-slate-400">
                (Pick &ldquo;All Boards &amp; Levels&rdquo; or specific boards)
              </span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={selectAllBoards}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[10px] font-bold transition",
                  isAllBoardsSelected
                    ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                    : "border-slate-200 bg-white text-slate-600 hover:border-primary/40 dark:border-white/15 dark:bg-[#111115] dark:text-slate-300"
                )}
              >
                {isAllBoardsSelected ? "✓ " : ""}
                {ALL_BOARDS_TAG}
              </button>
              {CURRICULUM_TAG_OPTIONS.map((tag) => {
                const active =
                  !selectedCurricula.includes(ALL_BOARDS_TAG) &&
                  selectedCurricula.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleCurriculum(tag)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[10px] font-bold transition",
                      active
                        ? "border-primary bg-primary/10 text-primary dark:border-accent dark:bg-accent/15 dark:text-accent"
                        : "border-slate-200 bg-white text-slate-600 hover:border-primary/40 dark:border-white/15 dark:bg-[#111115] dark:text-slate-300"
                    )}
                  >
                    {active ? "✓ " : "+ "}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Summary Description *
          </label>
          <textarea
            className="form-field min-h-[84px] w-full"
            placeholder="Concise 1–2 sentence overview shown on the card and top of the modal..."
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
          />
        </div>
      </div>

      {/* Collapsible Section 2: Schedule, Format & Audience */}
      <AdminDrawerSection
        title="Format & Target Audience"
        description="Class format, ideal students & prerequisites"
        badge={form.classFormat || null}
        defaultOpen={false}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Class Format
            </label>
            <input
              className="form-field w-full"
              placeholder="1-on-1 & Small Group"
              value={form.classFormat}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, classFormat: e.target.value }))
              }
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {FORMAT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, classFormat: preset }))
                  }
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[10px] font-semibold transition",
                    form.classFormat === preset
                      ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                      : "border-slate-200 text-slate-500 hover:border-primary/30 dark:border-white/10 dark:text-slate-400"
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Ideal For / Target Audience
            </label>
            <input
              className="form-field w-full"
              placeholder="e.g., Academic & General Training"
              value={form.targetAudience}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, targetAudience: e.target.value }))
              }
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Prerequisites (Optional)
          </label>
          <input
            className="form-field w-full"
            placeholder="e.g., Basic conversational English (B1+)"
            value={form.prerequisites}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, prerequisites: e.target.value }))
            }
          />
        </div>
      </AdminDrawerSection>

      {/* Collapsible Section 3: Syllabus PDF */}
      <AdminDrawerSection
        title="Downloadable Syllabus PDF"
        description="Attach a course outline or study plan PDF"
        badge={form.planPdfUrl ? "Attached" : null}
        defaultOpen={Boolean(form.planPdfUrl)}
      >
        <ProgramPdfUploader
          programId={form.id}
          pdf={{
            planPdfUrl: form.planPdfUrl,
            planPdfPublicId: form.planPdfPublicId,
            planPdfName: form.planPdfName,
            planPdfSizeBytes: form.planPdfSizeBytes,
            planPdfLabel: form.planPdfLabel,
          }}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          onNotifySuccess={onNotifySuccess}
          onNotifyError={onNotifyError}
        />
      </AdminDrawerSection>

      {/* Collapsible Section 4: Custom Specs & Card Preview */}
      <AdminDrawerSection
        title="Custom Specs & Card Preview"
        description="Bespoke spec pills and outer card preview picks"
        badge={
          form.customFields.length > 0
            ? `${form.customFields.length} custom`
            : selectedPreviewSpecs.length > 0
            ? `${selectedPreviewSpecs.length}/2 pinned`
            : null
        }
        defaultOpen={false}
      >
      {/* Unlimited Admin Custom Fields */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-[#141419]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary dark:text-white">
              Custom Program Fields ({form.customFields.length}/12)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Add bespoke specs for this program (e.g. Target Band, Exam Boards, Mock Tests).
            </p>
          </div>
          <button
            type="button"
            disabled={form.customFields.length >= 12}
            onClick={() => addCustomField()}
            className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-40 dark:bg-accent dark:text-primary"
          >
            <Plus className="h-3 w-3" />
            <span>Add Field</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Quick templates:
          </span>
          {CUSTOM_FIELD_TEMPLATES.map((tpl) => (
            <button
              key={tpl.name}
              type="button"
              onClick={() => applyCustomTemplate(tpl.fields)}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-bold text-primary transition hover:border-primary/40 dark:border-white/15 dark:bg-[#111115] dark:text-slate-200 dark:hover:border-accent/50"
            >
              + {tpl.name}
            </button>
          ))}
        </div>

        {form.customFields.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 px-3 py-3 text-center text-xs text-slate-500 dark:border-white/15 dark:text-slate-400">
            No custom fields added yet. Use a starter template above or tap &ldquo;Add Field&rdquo;.
          </p>
        ) : (
          <div className="space-y-2">
            {form.customFields.map((field, idx) => {
              const CurrentFieldIcon = getCustomFieldIcon(field.icon);
              const isPickerOpen = openIconRowIdx === idx;
              return (
                <div
                  key={`cf-${idx}`}
                  className="space-y-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-white/10 dark:bg-[#111115]"
                >
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenIconRowIdx(isPickerOpen ? null : idx)
                      }
                      title="Choose spec icon"
                      aria-label="Choose custom field icon"
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition",
                        isPickerOpen
                          ? "border-amber-400 bg-amber-100 text-amber-900 dark:border-accent dark:bg-accent/20 dark:text-accent"
                          : "border-amber-200/90 bg-amber-50/80 text-amber-800 hover:border-amber-400 dark:border-accent/25 dark:bg-accent/10 dark:text-accent"
                      )}
                    >
                      <CurrentFieldIcon className="h-3.5 w-3.5" />
                    </button>

                    <div className="grid flex-1 grid-cols-1 gap-1.5 sm:grid-cols-2">
                      <input
                        className="form-field w-full py-1.5 text-xs"
                        placeholder="Label (e.g., Target Band)"
                        value={field.label}
                        onChange={(e) =>
                          updateCustomField(idx, "label", e.target.value)
                        }
                      />
                      <input
                        className="form-field w-full py-1.5 text-xs"
                        placeholder="Value (e.g., Band 7.0 – 8.5+)"
                        value={field.value}
                        onChange={(e) =>
                          updateCustomField(idx, "value", e.target.value)
                        }
                      />
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveCustomField(idx, -1)}
                        aria-label="Move field up"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-white/10"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === form.customFields.length - 1}
                        onClick={() => moveCustomField(idx, 1)}
                        aria-label="Move field down"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-white/10"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (openIconRowIdx === idx) setOpenIconRowIdx(null);
                          removeCustomField(idx);
                        }}
                        aria-label="Remove field"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {isPickerOpen ? (
                    <div className="flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2 dark:border-white/10">
                      {CUSTOM_FIELD_ICON_OPTIONS.map((opt) => {
                        const OptIcon = opt.icon;
                        const active = (field.icon ?? "check") === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => updateCustomFieldIcon(idx, opt.key)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition",
                              active
                                ? "border-amber-400 bg-amber-100 text-amber-900 dark:border-accent dark:bg-accent dark:text-primary"
                                : "border-slate-200 bg-slate-50 text-slate-600 hover:border-amber-300 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                            )}
                          >
                            <OptIcon className="h-3 w-3 shrink-0" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 3B: Card Preview Specs Selector (Optional, Up to 2) */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-[#141419]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary dark:text-white">
              Card Preview Specs ({selectedPreviewSpecs.length}/2 Selected)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Choose up to 2 specs to preview on the outer card before opening View Details. Leave empty for Auto.
            </p>
          </div>
          {selectedPreviewSpecs.length > 0 ? (
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({ ...prev, cardPreviewSpecs: [] }))
              }
              className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 transition hover:border-primary hover:text-primary dark:border-white/15 dark:bg-[#111115] dark:text-slate-300 dark:hover:border-accent dark:hover:text-accent"
            >
              Reset to Auto
            </button>
          ) : (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary dark:bg-accent/15 dark:text-accent">
              Auto Mode
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {availablePreviewSpecs.map((spec) => {
            const selectedIdx = selectedPreviewSpecs.indexOf(spec.key);
            const isSelected = selectedIdx !== -1;
            return (
              <button
                key={spec.key}
                type="button"
                onClick={() => togglePreviewSpec(spec.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition",
                  isSelected
                    ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                    : "border-slate-200 bg-white text-slate-700 hover:border-primary/40 hover:text-primary dark:border-white/15 dark:bg-[#111115] dark:text-slate-300 dark:hover:border-accent/50"
                )}
              >
                {isSelected ? (
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white/20 text-[10px] font-extrabold dark:bg-primary/20">
                    {selectedIdx + 1}
                  </span>
                ) : null}
                <span>{spec.label}</span>
                <span
                  className={cn(
                    "max-w-[140px] truncate text-[10px] font-medium",
                    isSelected
                      ? "text-white/80 dark:text-primary/80"
                      : "text-slate-400 dark:text-slate-500"
                  )}
                >
                  ({spec.text})
                </span>
              </button>
            );
          })}
        </div>
      </div>
      </AdminDrawerSection>

      {/* Collapsible Section 5: Key Highlights & Assigned Tutors */}
      <AdminDrawerSection
        title="Highlights & Assigned Tutors"
        description="Modal checkmark points and linked tutor profiles"
        badge={
          form.highlights.length + form.tutorIds.length > 0
            ? `${form.highlights.length + form.tutorIds.length} set`
            : null
        }
        defaultOpen={false}
      >
      {/* Key Highlights */}
      <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-[#141419]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary dark:text-white">
              Key Highlights ({form.highlights.length}/6)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Short checkmark points shown in the modal summary.
            </p>
          </div>
          <button
            type="button"
            disabled={form.highlights.length >= 6}
            onClick={addHighlight}
            className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-primary disabled:opacity-40 dark:border-white/15 dark:bg-[#111115] dark:text-slate-200"
          >
            <Plus className="h-3 w-3" />
            <span>Add Point</span>
          </button>
        </div>

        {form.highlights.length > 0 ? (
          <div className="space-y-1.5">
            {form.highlights.map((hl, idx) => (
              <div key={`hl-${idx}`} className="flex items-center gap-1.5">
                <input
                  className="form-field flex-1 py-1.5 text-xs"
                  placeholder="e.g., Weekly parent progress check-ins & past-paper reviews"
                  value={hl}
                  onChange={(e) => updateHighlight(idx, e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeHighlight(idx)}
                  aria-label="Remove highlight"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Assigned Teachers */}
      <ProgramTeacherPicker
        selectedTutorIds={form.tutorIds}
        availableTutors={availableTutors}
        onChange={(nextTutorIds) =>
          setForm((prev) => ({ ...prev, tutorIds: nextTutorIds }))
        }
      />
      </AdminDrawerSection>

      {/* Collapsible Section 6: Icon & WhatsApp Counselor */}
      <AdminDrawerSection
        title="Icon & WhatsApp Number"
        description="Program badge icon and counselor inquiry routing"
        badge={PROGRAM_ICON_OPTIONS.find((o) => o.key === form.icon)?.label ?? null}
        defaultOpen={false}
      >
      {/* Visual Icon Picker */}
      <div>
        <label className="mb-2 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Program Icon
        </label>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
          {PROGRAM_ICON_OPTIONS.map((opt) => {
            const OptIcon = opt.icon;
            const selected = form.icon === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, icon: opt.key }))}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-[10px] font-semibold transition",
                  selected
                    ? "border-accent bg-accent/10 text-primary ring-2 ring-accent/30 dark:text-accent"
                    : "border-slate-200 bg-white text-slate-600 hover:border-primary/30 dark:border-white/10 dark:bg-[#111115] dark:text-slate-300"
                )}
              >
                <OptIcon className="h-4 w-4" />
                <span className="max-w-full truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* WhatsApp Counselor */}
      <div>
        <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          WhatsApp Counselor Number
        </label>
        <input
          className="form-field w-full"
          placeholder={DEFAULT_PRIMARY_WA_NUMBER}
          value={form.contactNumber}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, contactNumber: e.target.value }))
          }
        />
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                contactNumber: DEFAULT_PRIMARY_WA_NUMBER,
              }))
            }
            className={cn(
              "rounded-full border px-2.5 py-1 text-[10px] font-semibold",
              form.contactNumber === DEFAULT_PRIMARY_WA_NUMBER
                ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                : "border-slate-200 text-slate-500 dark:border-white/10 dark:text-slate-400"
            )}
          >
            Primary Admissions
          </button>
          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                contactNumber: DEFAULT_SECONDARY_WA_NUMBER,
              }))
            }
            className={cn(
              "rounded-full border px-2.5 py-1 text-[10px] font-semibold",
              form.contactNumber === DEFAULT_SECONDARY_WA_NUMBER
                ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                : "border-slate-200 text-slate-500 dark:border-white/10 dark:text-slate-400"
            )}
          >
            Secondary Counselor
          </button>
        </div>
        <p className="mt-1 text-[10px] text-slate-400">
          Program title is automatically pre-filled in WhatsApp messages.
        </p>
      </div>
      </AdminDrawerSection>
    </div>
  );
}
