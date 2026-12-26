"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Trash2,
  X,
} from "lucide-react";
import {
  AdminDrawerSection,
  AdminEditorDrawer,
} from "@/components/admin/admin-editor-drawer";
import { useAdminContext } from "@/components/admin/admin-context";
import { adminFetch } from "@/lib/admin-client";
import { useAdminDraft, usePersistedState } from "@/lib/admin-persistence";
import { sortCategoriesForDisplay } from "@/hooks/use-catalog-data";
import {
  CATEGORY_THEMES,
  CATEGORY_THEME_KEYS,
  PROGRAM_ICON_OPTIONS,
  getCategoryIcon,
  getCategoryTheme,
  inferCategoryColorTheme,
} from "@/lib/program-themes";
import {
  inferCategoryProgramType,
  type CategoryColorTheme,
  type Program,
  type ProgramCategoryMeta,
  type ProgramIconKey,
} from "@/lib/programs";
import { cn } from "@/lib/utils";

type CategoryFilter = "active" | "draft" | "archived" | "all";

interface CategoryDraft {
  id: string;
  title: string;
  description: string;
  icon: ProgramIconKey;
  colorTheme: CategoryColorTheme;
  isDraft: boolean;
  isArchived: boolean;
}

const EMPTY_DRAFT: CategoryDraft = {
  id: "",
  title: "",
  description: "",
  icon: "graduation",
  colorTheme: "blue",
  isDraft: false,
  isArchived: false,
};

interface SafeActionModalState {
  mode: "delete" | "archive";
  category: ProgramCategoryMeta;
  courseCount: number;
  targetCategoryId: string;
  archiveCourses: boolean;
}

interface AdminCategoriesPanelProps {
  categories: ProgramCategoryMeta[];
  courses: Program[];
  loading: boolean;
  onReload: () => Promise<void>;
  onViewCategoryCourses?: (categoryId: string) => void;
  createSignal?: number;
}

export function AdminCategoriesPanel({
  categories,
  courses,
  loading,
  onReload,
  onViewCategoryCourses,
  createSignal = 0,
}: AdminCategoriesPanelProps) {
  const { refreshSummary, notifySuccess, notifyError } = useAdminContext();

  const [filter, setFilter] = usePersistedState<CategoryFilter>(
    "categories_filter",
    "active"
  );

  const {
    draft: form,
    setDraft: setForm,
    loadRecord,
    clearDraft,
    restoredFromDraft,
  } = useAdminDraft<CategoryDraft>("category_editor_v2", EMPTY_DRAFT);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [safeModal, setSafeModal] = useState<SafeActionModalState | null>(null);

  useEffect(() => {
    if (createSignal > 0) {
      setSelectedId("");
      if (!restoredFromDraft || form.id) {
        clearDraft(EMPTY_DRAFT);
      }
      setDrawerOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createSignal]);

  const sortedCategories = useMemo(
    () =>
      sortCategoriesForDisplay(categories).filter(
        (cat) => inferCategoryProgramType(cat) === "course"
      ),
    [categories]
  );

  const courseCountsByCategory = useMemo(() => {
    const map = new Map<string, { active: number; total: number }>();
    for (const course of courses) {
      const current = map.get(course.category) ?? { active: 0, total: 0 };
      current.total += 1;
      if (!course.isArchived) {
        current.active += 1;
      }
      map.set(course.category, current);
    }
    return map;
  }, [courses]);

  const counts = useMemo(() => {
    let active = 0;
    let draft = 0;
    let archived = 0;
    for (const item of sortedCategories) {
      if (item.isArchived) archived += 1;
      else if (item.isDraft) draft += 1;
      else active += 1;
    }
    return { active, draft, archived, all: sortedCategories.length };
  }, [sortedCategories]);

  const visibleItems = useMemo(() => {
    return sortedCategories.filter((item) => {
      if (filter === "active" && (item.isArchived || item.isDraft)) return false;
      if (filter === "draft" && (item.isArchived || !item.isDraft)) return false;
      if (filter === "archived" && !item.isArchived) return false;
      return true;
    });
  }, [filter, sortedCategories]);

  const openEditDrawer = (item: ProgramCategoryMeta) => {
    setSelectedId(item.id);
    const inferredTheme = inferCategoryColorTheme(item);
    loadRecord({
      id: item.id,
      title: item.title,
      description: item.description,
      icon: item.icon ?? "graduation",
      colorTheme: inferredTheme,
      isDraft: Boolean(item.isDraft),
      isArchived: item.isArchived ?? false,
    });
    setDrawerOpen(true);
  };

  const getAlternativeCategories = (excludeId: string) =>
    sortedCategories.filter((cat) => cat.id !== excludeId && !cat.isArchived);

  const handleRequestArchiveToggle = (item: ProgramCategoryMeta) => {
    if (item.isArchived) {
      void executeArchiveToggle(item, false);
      return;
    }
    const courseCount = courseCountsByCategory.get(item.id)?.total ?? 0;
    if (courseCount > 0) {
      const alternatives = getAlternativeCategories(item.id);
      setSafeModal({
        mode: "archive",
        category: item,
        courseCount,
        targetCategoryId: alternatives[0]?.id ?? "",
        archiveCourses: true,
      });
      return;
    }
    void executeArchiveToggle(item, true);
  };

  const handleRequestDelete = (item: ProgramCategoryMeta) => {
    const courseCount = courseCountsByCategory.get(item.id)?.total ?? 0;
    if (courseCount > 0) {
      const alternatives = getAlternativeCategories(item.id);
      setSafeModal({
        mode: "delete",
        category: item,
        courseCount,
        targetCategoryId: alternatives[0]?.id ?? "",
        archiveCourses: alternatives.length === 0,
      });
      return;
    }
    if (!window.confirm(`Delete category "${item.title}" permanently?`)) {
      return;
    }
    void executeDelete(item.id);
  };

  const executeArchiveToggle = async (
    item: ProgramCategoryMeta,
    isArchived: boolean,
    options?: { archiveCourses?: boolean; reassignToCategoryId?: string }
  ) => {
    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/categories", {
        method: "PATCH",
        body: JSON.stringify({
          id: item.id,
          isArchived,
          ...(options?.archiveCourses ? { archiveCourses: true } : {}),
          ...(options?.reassignToCategoryId
            ? { reassignToCategoryId: options.reassignToCategoryId }
            : {}),
        }),
      });
      await onReload();
      void refreshSummary(true);
      setSafeModal(null);
      notifySuccess(
        isArchived ? `"${item.title}" archived.` : `"${item.title}" restored.`
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to update category.");
    } finally {
      setBusyId(null);
    }
  };

  const executeDelete = async (
    id: string,
    options?: { reassignToCategoryId?: string; archiveCourses?: boolean }
  ) => {
    setBusyId(id);
    try {
      await adminFetch<{ ok: boolean; reassignedCount?: number }>("/api/admin/categories", {
        method: "DELETE",
        body: JSON.stringify({
          id,
          ...(options?.reassignToCategoryId
            ? { reassignToCategoryId: options.reassignToCategoryId }
            : {}),
          ...(options?.archiveCourses ? { archiveCourses: true } : {}),
        }),
      });
      await onReload();
      void refreshSummary(true);
      if (selectedId === id) {
        setDrawerOpen(false);
        clearDraft(EMPTY_DRAFT);
      }
      setSafeModal(null);
      notifySuccess(
        options?.reassignToCategoryId
          ? "Courses reassigned and category deleted."
          : "Category deleted."
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to delete category.");
    } finally {
      setBusyId(null);
    }
  };

  const moveOrder = async (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= visibleItems.length) {
      return;
    }

    const reorderedVisible = [...visibleItems];
    const [moved] = reorderedVisible.splice(index, 1);
    reorderedVisible.splice(targetIndex, 0, moved);

    const visibleIdSet = new Set(reorderedVisible.map((item) => item.id));
    const remainingIds = sortedCategories
      .filter((item) => !visibleIdSet.has(item.id))
      .map((item) => item.id);
    const orderedIds = [...reorderedVisible.map((item) => item.id), ...remainingIds];

    setBusyId(moved.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/categories", {
        method: "PATCH",
        body: JSON.stringify({ orderedIds }),
      });
      await onReload();
      notifySuccess("Category order updated.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to reorder categories.");
    } finally {
      setBusyId(null);
    }
  };

  const executeDraftToggle = async (item: ProgramCategoryMeta) => {
    if (item.isDraft && (!item.title?.trim() || !item.description?.trim())) {
      openEditDrawer(item);
      notifyError("Add a description before publishing this learning track.");
      return;
    }

    setBusyId(item.id);
    try {
      const nextDraft = !item.isDraft;
      await adminFetch<{ ok: boolean }>("/api/admin/categories", {
        method: "PATCH",
        body: JSON.stringify({ id: item.id, isDraft: nextDraft }),
      });
      await onReload();
      void refreshSummary(true);
      notifySuccess(
        nextDraft ? `"${item.title}" moved to Drafts.` : `"${item.title}" published live!`
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to update draft state.");
    } finally {
      setBusyId(null);
    }
  };

  const isDraftValid = Boolean(form.title.trim());
  const isFormValid = Boolean(form.title.trim()) && Boolean(form.description.trim());

  const commitSave = async (asDraft = false) => {
    if (asDraft) {
      if (!isDraftValid) {
        notifyError("Title is required to save a draft.");
        return;
      }
    } else if (!isFormValid) {
      notifyError("Title and description are required to publish.");
      return;
    }

    const normalizedTitle = form.title.trim().toLowerCase();
    if (
      normalizedTitle.includes("academic") ||
      normalizedTitle.includes("tutoring")
    ) {
      notifyError(
        "Academic Tutoring is a built-in section and cannot be added as a course category."
      );
      return;
    }

    setSaving(true);
    try {
      const theme = CATEGORY_THEMES[form.colorTheme] ?? CATEGORY_THEMES.blue;
      const payload: Partial<ProgramCategoryMeta> = {
        ...(selectedId ? { id: selectedId } : {}),
        title: form.title.trim(),
        description: form.description.trim(),
        icon: form.icon,
        colorTheme: form.colorTheme,
        badgeClassName: theme.badgeClassName,
        isDraft: asDraft,
        isArchived: asDraft ? false : form.isArchived,
      };

      await adminFetch<{ ok: boolean }>("/api/admin/categories", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await onReload();
      void refreshSummary(true);
      clearDraft(EMPTY_DRAFT);
      setDrawerOpen(false);
      notifySuccess(
        asDraft
          ? "Learning track saved as draft."
          : selectedId
            ? "Category saved & published."
            : "Learning track published!"
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to save category.");
    } finally {
      setSaving(false);
    }
  };

  const previewTheme = CATEGORY_THEMES[form.colorTheme] ?? CATEGORY_THEMES.blue;
  const PreviewIcon = getCategoryIcon({ icon: form.icon });

  return (
    <div className="space-y-4">
      {/* Status Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_6px_20px_-16px_rgba(0,40,85,0.16)] dark:border-white/10 dark:bg-[#111115] dark:shadow-none">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "active", label: "Active", count: counts.active },
              { id: "draft", label: "Drafts", count: counts.draft },
              { id: "archived", label: "Archived", count: counts.archived },
              { id: "all", label: "All", count: counts.all },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
                  active
                    ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                    : "border-slate-200 bg-slate-50 text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                )}
              >
                <span>{tab.label}</span>
                <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px] leading-none dark:bg-white/10">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Use ↑ / ↓ to control display order on &lsquo;/courses&rsquo; &amp; Homepage
        </p>
      </div>

      {/* Category Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`cat-skel-${i}`}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#111115]"
            />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center dark:border-white/15 dark:bg-[#111115]">
          <p className="text-sm font-bold text-primary dark:text-white">
            No categories in this view.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibleItems.map((item, idx) => {
            const Icon = getCategoryIcon(item);
            const theme = getCategoryTheme(item);
            const stats = courseCountsByCategory.get(item.id) ?? {
              active: 0,
              total: 0,
            };
            const isBusy = busyId === item.id;

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_6px_20px_-16px_rgba(0,40,85,0.16)] dark:border-white/10 dark:bg-[#111115] dark:shadow-none"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                      theme.iconTileClassName
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="font-display text-sm font-extrabold text-primary dark:text-white sm:text-base">
                          {item.title}
                        </h3>
                        {item.isDraft && !item.isArchived ? (
                          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                            Draft
                          </span>
                        ) : null}
                        {item.isArchived ? (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-white/10 dark:text-slate-400">
                            Archived
                          </span>
                        ) : null}
                      </div>

                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                          theme.badgeClassName
                        )}
                      >
                        {stats.active} active{stats.total > stats.active ? ` / ${stats.total}` : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-3 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => openEditDrawer(item)}
                    className="inline-flex min-h-[34px] items-center rounded-full bg-primary px-3.5 text-xs font-bold text-white dark:bg-accent dark:text-primary"
                  >
                    Edit
                  </button>

                  {onViewCategoryCourses ? (
                    <button
                      type="button"
                      onClick={() => onViewCategoryCourses(item.id)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-slate-200 px-3 text-xs font-bold text-primary transition hover:border-primary/40 dark:border-white/15 dark:text-slate-200 dark:hover:border-accent/50"
                    >
                      <span>Courses</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  ) : null}

                  {/* Reorder Controls */}
                  <div className="inline-flex items-center overflow-hidden rounded-full border border-slate-200 dark:border-white/15">
                    <button
                      type="button"
                      disabled={isBusy || idx === 0}
                      onClick={() => void moveOrder(idx, -1)}
                      aria-label={`Move ${item.title} up`}
                      className="flex h-[32px] w-8 items-center justify-center text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-white/10"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || idx === visibleItems.length - 1}
                      onClick={() => void moveOrder(idx, 1)}
                      aria-label={`Move ${item.title} down`}
                      className="flex h-[32px] w-8 items-center justify-center border-l border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {!item.isArchived ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void executeDraftToggle(item)}
                      className={cn(
                        "inline-flex min-h-[34px] items-center rounded-full border px-3 text-xs font-bold disabled:opacity-50",
                        item.isDraft
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                          : "border-amber-300/80 bg-amber-50/70 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                      )}
                    >
                      {item.isDraft ? "Publish" : "Draft"}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRequestArchiveToggle(item)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-slate-200 px-3 text-xs font-bold text-slate-600 disabled:opacity-50 dark:border-white/15 dark:text-slate-300"
                  >
                    {item.isArchived ? (
                      <ArchiveRestore className="h-3 w-3" />
                    ) : (
                      <Archive className="h-3 w-3" />
                    )}
                    <span>{item.isArchived ? "Restore" : "Archive"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRequestDelete(item)}
                    className="ml-auto inline-flex min-h-[34px] items-center gap-1 rounded-full border border-red-200 px-3 text-xs font-bold text-red-700 disabled:opacity-50 dark:border-red-500/35 dark:text-red-300"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Category Editor Drawer with Visual Icon & Color Swatch Pickers */}
      <AdminEditorDrawer
        open={drawerOpen}
        title={selectedId ? "Edit Course Category" : "Add Course Category"}
        subtitle="Course Category"
        restoredFromDraft={!selectedId && restoredFromDraft}
        onDiscardDraft={() => clearDraft(EMPTY_DRAFT)}
        onClose={() => setDrawerOpen(false)}
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!isDraftValid || saving}
              onClick={() => void commitSave(true)}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-full border border-amber-400/80 bg-amber-50 px-4 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
            >
              Draft
            </button>
            <button
              type="button"
              disabled={!isFormValid || saving}
              onClick={() => void commitSave(false)}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full bg-accent px-5 text-xs font-extrabold text-primary transition hover:bg-accent-light disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : selectedId && !form.isDraft
                  ? "Save Changes"
                  : "Publish Category"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Live Pill & Icon Preview */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-[#141419]">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  previewTheme.iconTileClassName
                )}
              >
                <PreviewIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-extrabold text-primary dark:text-white">
                  {form.title.trim() || "Category Title Preview"}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {previewTheme.label} Theme
                </p>
              </div>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold",
                previewTheme.badgeClassName
              )}
            >
              All Levels
            </span>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Track Title *
            </label>
            <input
              className="form-field w-full"
              placeholder="e.g., Business & Finance Courses"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Short Description *
            </label>
            <textarea
              className="form-field min-h-[88px] w-full"
              placeholder="1–2 sentences describing what students learn in this track..."
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
            />
          </div>

          <AdminDrawerSection
            title="Color Theme & Icon"
            description="Dual-mode badge color and category icon"
            badge={previewTheme.label}
            defaultOpen={!selectedId}
          >
            {/* 8-Color Dual-Mode Theme Picker */}
            <div>
              <label className="mb-2 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Color Theme (Light &amp; Dark)
              </label>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {CATEGORY_THEME_KEYS.map((key) => {
                  const option = CATEGORY_THEMES[key];
                  const selected = form.colorTheme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, colorTheme: key }))}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition",
                        selected
                          ? "border-accent bg-accent/10 text-primary ring-2 ring-accent/30 dark:text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-primary/30 dark:border-white/10 dark:bg-[#111115] dark:text-slate-200"
                      )}
                    >
                      <span
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 rounded-full",
                          option.swatchClassName
                        )}
                      />
                      <span className="truncate">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visual Icon Grid Picker */}
            <div>
              <label className="mb-2 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Category Icon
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
          </AdminDrawerSection>
        </div>
      </AdminEditorDrawer>

      {/* Safe Delete / Archive Modal (Zero Orphaned Courses) */}
      {safeModal ? (
        <div
          data-no-swipe="true"
          className="fixed inset-0 z-[75] flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSafeModal(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-white/15 dark:bg-[#111115]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-primary dark:text-white">
                    {safeModal.mode === "delete"
                      ? `Delete "${safeModal.category.title}"?`
                      : `Archive "${safeModal.category.title}"?`}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Contains {safeModal.courseCount}{" "}
                    {safeModal.courseCount === 1 ? "course" : "courses"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSafeModal(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 dark:border-white/15 dark:text-slate-300"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {safeModal.mode === "delete" ? (
                <>
                  <p>
                    To avoid orphaned courses, choose where to move these{" "}
                    <strong>{safeModal.courseCount}</strong>{" "}
                    {safeModal.courseCount === 1 ? "course" : "courses"} before deleting
                    this category:
                  </p>
                  {getAlternativeCategories(safeModal.category.id).length > 0 ? (
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Reassign Courses To
                      </label>
                      <select
                        className="form-field w-full"
                        value={safeModal.targetCategoryId}
                        onChange={(e) =>
                          setSafeModal((prev) =>
                            prev ? { ...prev, targetCategoryId: e.target.value } : null
                          )
                        }
                      >
                        {getAlternativeCategories(safeModal.category.id).map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                      No other active categories are available. Courses in this track
                      will be archived safely when deleted.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p>
                    Choose what should happen to the{" "}
                    <strong>{safeModal.courseCount}</strong>{" "}
                    {safeModal.courseCount === 1 ? "course" : "courses"} inside this
                    track:
                  </p>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-[#09090b]">
                    <input
                      type="checkbox"
                      checked={safeModal.archiveCourses}
                      onChange={(e) =>
                        setSafeModal((prev) =>
                          prev ? { ...prev, archiveCourses: e.target.checked } : null
                        )
                      }
                      className="h-4 w-4 accent-primary dark:accent-accent"
                    />
                    <span className="font-semibold text-primary dark:text-white">
                      Also archive all {safeModal.courseCount} courses in this track
                    </span>
                  </label>
                </>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSafeModal(null)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600 dark:border-white/15 dark:text-slate-300"
              >
                Cancel
              </button>
              {safeModal.mode === "delete" ? (
                <button
                  type="button"
                  disabled={busyId === safeModal.category.id}
                  onClick={() =>
                    void executeDelete(safeModal.category.id, {
                      reassignToCategoryId: safeModal.targetCategoryId || undefined,
                      archiveCourses: !safeModal.targetCategoryId,
                    })
                  }
                  className="rounded-full bg-red-600 px-5 py-2 text-xs font-extrabold text-white transition hover:bg-red-700 disabled:opacity-50"
                >
                  {safeModal.targetCategoryId
                    ? "Reassign & Delete"
                    : "Archive Courses & Delete"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyId === safeModal.category.id}
                  onClick={() =>
                    void executeArchiveToggle(safeModal.category, true, {
                      archiveCourses: safeModal.archiveCourses,
                    })
                  }
                  className="rounded-full bg-primary px-5 py-2 text-xs font-extrabold text-white dark:bg-accent dark:text-primary"
                >
                  Confirm Archive
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
