"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckSquare,
  Copy,
  Eye,
  FileText,
  FolderKanban,
  Plus,
  Search,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminEditorDrawer } from "@/components/admin/admin-editor-drawer";
import { AdminCategoriesPanel } from "@/components/admin/admin-categories-panel";
import {
  draftFromProgram,
  EMPTY_PROGRAM_EDITOR_DRAFT,
  ProgramEditorFields,
  type ProgramEditorDraft,
} from "@/components/admin/program-editor-fields";
import { useAdminContext } from "@/components/admin/admin-context";
import { adminFetch } from "@/lib/admin-client";
import {
  readAdminCache,
  useAdminDraft,
  usePersistedState,
  writeAdminCache,
} from "@/lib/admin-persistence";
import {
  sortCategoriesForDisplay,
  sortProgramsForDisplay,
} from "@/hooks/use-catalog-data";
import { ProgramCard } from "@/components/programs/program-card";
import { ProgramModal } from "@/components/programs/program-modal";
import { getCategoryTheme, getProgramIcon } from "@/lib/program-themes";
import {
  buildDefaultProgramWhatsappLink,
  inferCategoryProgramType,
  inferProgramType,
  sanitizeCardPreviewSpecs,
  sanitizeProgramCustomFields,
  sanitizeStringList,
  type Program,
  type ProgramCategoryMeta,
  type ProgramType,
} from "@/lib/programs";
import type { TutorMember } from "@/lib/tutors";
import { cn } from "@/lib/utils";

type CatalogTab = "programs" | "categories";
type ProgramStatusFilter = "active" | "draft" | "archived" | "all";
type PdfFilter = "all" | "has-pdf" | "missing-pdf";
type TypeFilter = "all" | ProgramType;

function AdminProgramsContent() {
  const searchParams = useSearchParams();
  const openNewParam = searchParams.get("new") === "1";
  const categoryParam = searchParams.get("category");
  const tabParam = searchParams.get("tab");

  const { refreshSummary, notifySuccess, notifyError } = useAdminContext();

  const [activeTab, setActiveTab] = useState<CatalogTab>(
    tabParam === "categories" ? "categories" : "programs"
  );
  const [categoryCreateSignal, setCategoryCreateSignal] = useState(0);

  const [items, setItems] = useState<Program[]>(() => {
    return readAdminCache<Program[]>("courses_list", 180_000) ?? [];
  });
  const [categories, setCategories] = useState<ProgramCategoryMeta[]>(() => {
    return readAdminCache<ProgramCategoryMeta[]>("categories_list", 180_000) ?? [];
  });
  const [tutors, setTutors] = useState<TutorMember[]>(() => {
    return readAdminCache<TutorMember[]>("tutors_picker_list", 180_000) ?? [];
  });
  const [loading, setLoading] = useState(() => items.length === 0);

  const [statusFilter, setStatusFilter] = usePersistedState<ProgramStatusFilter>(
    "courses_status",
    "active"
  );
  const [categoryFilter, setCategoryFilter] = usePersistedState<string>(
    "courses_category",
    "all"
  );
  const [pdfFilter, setPdfFilter] = usePersistedState<PdfFilter>(
    "courses_pdf_filter",
    "all"
  );
  const [typeFilter, setTypeFilter] = usePersistedState<TypeFilter>(
    "courses_type_filter",
    "all"
  );
  const [searchQuery, setSearchQuery] = usePersistedState<string>(
    "courses_search",
    ""
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTargetCategory, setBulkTargetCategory] = useState<string>("");
  const [bulkBusy, setBulkBusy] = useState(false);

  const {
    draft: form,
    setDraft: setForm,
    loadRecord,
    clearDraft,
    restoredFromDraft,
  } = useAdminDraft<ProgramEditorDraft>(
    "course_editor_v2",
    EMPTY_PROGRAM_EDITOR_DRAFT
  );

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [showCardPreview, setShowCardPreview] = useState(false);
  const [previewModalProgram, setPreviewModalProgram] = useState<Program | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadProgramsOnly = async () => {
    try {
      const programsRes = await fetch("/api/programs?includeArchived=1", {
        cache: "no-store",
      });
      const programsJson = (await programsRes.json()) as { data?: Program[] };
      const fetchedPrograms = programsJson.data ?? [];
      setItems(fetchedPrograms);
      writeAdminCache("courses_list", fetchedPrograms);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to load programs.");
    }
  };

  const load = async () => {
    try {
      const [programsRes, catRes, tutorsRes] = await Promise.all([
        fetch("/api/programs?includeArchived=1", { cache: "no-store" }),
        fetch("/api/categories?includeArchived=1", { cache: "no-store" }),
        fetch("/api/tutors", { cache: "no-store" }),
      ]);
      const programsJson = (await programsRes.json()) as { data?: Program[] };
      const catJson = (await catRes.json()) as { data?: ProgramCategoryMeta[] };
      const tutorsJson = (await tutorsRes.json()) as { data?: TutorMember[] };
      const fetchedPrograms = programsJson.data ?? [];
      const fetchedCats = catJson.data ?? [];
      const fetchedTutors = tutorsJson.data ?? [];
      setItems(fetchedPrograms);
      setCategories(fetchedCats);
      setTutors(fetchedTutors);
      writeAdminCache("courses_list", fetchedPrograms);
      writeAdminCache("categories_list", fetchedCats);
      writeAdminCache("tutors_picker_list", fetchedTutors);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to load programs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (categoryParam) {
      setCategoryFilter(categoryParam);
      setActiveTab("programs");
    }
  }, [categoryParam, setCategoryFilter]);

  useEffect(() => {
    if (tabParam === "categories") {
      setActiveTab("categories");
    } else if (tabParam === "programs") {
      setActiveTab("programs");
    }
  }, [tabParam]);

  useEffect(() => {
    if (openNewParam) {
      if (tabParam === "categories") {
        setActiveTab("categories");
        setCategoryCreateSignal((n) => n + 1);
      } else {
        setActiveTab("programs");
        setSelectedId("");
        setDrawerOpen(true);
      }
    }
  }, [openNewParam, tabParam]);

  const sortedCategories = useMemo(
    () => sortCategoriesForDisplay(categories),
    [categories]
  );

  const activeCategories = useMemo(
    () => sortedCategories.filter((cat) => !cat.isArchived && !cat.isDraft),
    [sortedCategories]
  );

  const activeCourseCategories = useMemo(
    () =>
      activeCategories.filter(
        (cat) => inferCategoryProgramType(cat) === "course"
      ),
    [activeCategories]
  );

  useEffect(() => {
    if (!bulkTargetCategory && activeCategories.length > 0) {
      setBulkTargetCategory(activeCategories[0].id);
    }
  }, [activeCategories, bulkTargetCategory]);

  const sortedItems = useMemo(() => sortProgramsForDisplay(items), [items]);

  const categoryMap = useMemo(
    () => new Map(sortedCategories.map((c) => [c.id, c])),
    [sortedCategories]
  );

  const counts = useMemo(() => {
    let active = 0;
    let draft = 0;
    let archived = 0;
    let withPdf = 0;
    for (const item of sortedItems) {
      if (item.isArchived) archived += 1;
      else if (item.isDraft) draft += 1;
      else active += 1;
      if (item.planPdfUrl?.trim()) withPdf += 1;
    }
    return {
      active,
      draft,
      archived,
      all: sortedItems.length,
      withPdf,
      activeCategories: activeCourseCategories.length,
    };
  }, [activeCourseCategories.length, sortedItems]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedItems.filter((item) => {
      if (statusFilter === "active" && (item.isArchived || item.isDraft)) return false;
      if (statusFilter === "draft" && (item.isArchived || !item.isDraft)) return false;
      if (statusFilter === "archived" && !item.isArchived) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (typeFilter !== "all") {
        const itemType = inferProgramType(item, categoryMap.get(item.category));
        if (itemType !== typeFilter) return false;
      }
      const hasPdf = Boolean(item.planPdfUrl?.trim());
      if (pdfFilter === "has-pdf" && !hasPdf) return false;
      if (pdfFilter === "missing-pdf" && hasPdf) return false;
      if (q) {
        const catTitle = categoryMap.get(item.category)?.title ?? "";
        const hay = `${item.title} ${item.subcategory} ${item.level} ${item.description} ${catTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    categoryFilter,
    categoryMap,
    pdfFilter,
    searchQuery,
    sortedItems,
    statusFilter,
    typeFilter,
  ]);

  const canReorder =
    statusFilter === "active" &&
    !searchQuery.trim() &&
    pdfFilter === "all" &&
    typeFilter === "all";

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = visibleItems.map((item) => item.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...visibleIds])));
    }
  };

  const openCreateDrawer = () => {
    setSelectedId("");
    setShowCardPreview(false);
    if (!restoredFromDraft || form.id) {
      clearDraft({
        ...EMPTY_PROGRAM_EDITOR_DRAFT,
        category:
          categoryFilter !== "all"
            ? categoryFilter
            : activeCategories[0]?.id ?? "academic",
      });
    }
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: Program) => {
    setSelectedId(item.id);
    setShowCardPreview(false);
    loadRecord(draftFromProgram(item));
    setDrawerOpen(true);
  };

  const openDuplicateDrawer = (item: Program) => {
    setSelectedId("");
    setShowCardPreview(false);
    loadRecord({
      ...draftFromProgram(item),
      id: "",
      title: `${item.title} (Copy)`,
      planPdfUrl: "",
      planPdfPublicId: "",
      planPdfName: "",
      planPdfSizeBytes: undefined,
      planPdfLabel: "",
      isDraft: false,
      isArchived: false,
    });
    setDrawerOpen(true);
    notifySuccess(`Duplicated "${item.title}" into editor.`);
  };

  const quickMoveCategory = async (item: Program, targetCategory: string) => {
    if (!targetCategory || targetCategory === item.category) {
      return;
    }
    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/programs", {
        method: "PATCH",
        body: JSON.stringify({ id: item.id, category: targetCategory }),
      });
      await loadProgramsOnly();
      void refreshSummary(true);
      const targetName = categoryMap.get(targetCategory)?.title ?? targetCategory;
      notifySuccess(`Moved "${item.title}" to ${targetName}.`);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to move program.");
    } finally {
      setBusyId(null);
    }
  };

  const runBulkAction = async (patch: {
    category?: string;
    isArchived?: boolean;
    isDraft?: boolean;
  }) => {
    if (selectedIds.length === 0) {
      return;
    }
    setBulkBusy(true);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/programs", {
        method: "PATCH",
        body: JSON.stringify({ ids: selectedIds, ...patch }),
      });
      await loadProgramsOnly();
      void refreshSummary(true);
      const count = selectedIds.length;
      setSelectedIds([]);
      if (patch.category) {
        const targetName = categoryMap.get(patch.category)?.title ?? patch.category;
        notifySuccess(`Moved ${count} program(s) to ${targetName}.`);
      } else if (patch.isDraft === true) {
        notifySuccess(`Moved ${count} program(s) to Drafts.`);
      } else if (patch.isDraft === false) {
        notifySuccess(`Published ${count} program(s).`);
      } else if (patch.isArchived === true) {
        notifySuccess(`Archived ${count} program(s).`);
      } else if (patch.isArchived === false) {
        notifySuccess(`Restored ${count} program(s).`);
      }
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Bulk action failed.");
    } finally {
      setBulkBusy(false);
    }
  };

  const moveProgramOrder = async (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= visibleItems.length) {
      return;
    }
    const reorderedVisible = [...visibleItems];
    const [moved] = reorderedVisible.splice(index, 1);
    reorderedVisible.splice(targetIndex, 0, moved);

    const visibleSet = new Set(reorderedVisible.map((c) => c.id));
    const remainingIds = sortedItems
      .filter((c) => !visibleSet.has(c.id))
      .map((c) => c.id);
    const orderedIds = [...reorderedVisible.map((c) => c.id), ...remainingIds];

    setBusyId(moved.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/programs", {
        method: "PATCH",
        body: JSON.stringify({ orderedIds }),
      });
      await load();
      notifySuccess("Program display order updated.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to reorder programs.");
    } finally {
      setBusyId(null);
    }
  };

  const toggleDraft = async (item: Program) => {
    if (
      item.isDraft &&
      (!item.title?.trim() ||
        !item.description?.trim() ||
        !item.subcategory?.trim() ||
        !item.level?.trim())
    ) {
      openEditDrawer(item);
      notifyError("Fill in Description, Subcategory, and Level before publishing.");
      return;
    }

    setBusyId(item.id);
    try {
      const nextDraft = !item.isDraft;
      await adminFetch<{ ok: boolean }>("/api/admin/programs", {
        method: "PATCH",
        body: JSON.stringify({ id: item.id, isDraft: nextDraft }),
      });
      await loadProgramsOnly();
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

  const toggleArchive = async (item: Program) => {
    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/programs", {
        method: "PATCH",
        body: JSON.stringify({ id: item.id, isArchived: !item.isArchived }),
      });
      await loadProgramsOnly();
      void refreshSummary(true);
      notifySuccess(
        item.isArchived ? `"${item.title}" restored.` : `"${item.title}" archived.`
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to update archive state.");
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (item: Program) => {
    if (!window.confirm(`Delete "${item.title}" permanently?`)) {
      return;
    }
    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/programs", {
        method: "DELETE",
        body: JSON.stringify({ id: item.id }),
      });
      await loadProgramsOnly();
      void refreshSummary(true);
      setSelectedIds((prev) => prev.filter((id) => id !== item.id));
      if (selectedId === item.id) {
        setDrawerOpen(false);
        clearDraft(EMPTY_PROGRAM_EDITOR_DRAFT);
      }
      notifySuccess("Program deleted.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to delete program.");
    } finally {
      setBusyId(null);
    }
  };

  const isDraftValid = Boolean(form.title.trim());

  const isFormValid =
    Boolean(form.title.trim()) &&
    Boolean(form.description.trim()) &&
    Boolean(form.level.trim()) &&
    Boolean(form.subcategory.trim()) &&
    Boolean(form.category);

  const commitSave = async (asDraft = false) => {
    if (asDraft) {
      if (!isDraftValid) {
        notifyError("Please enter a Program Title to save a draft.");
        return;
      }
    } else if (!isFormValid) {
      notifyError("Please fill in Title, Subcategory, Level, and Description to publish.");
      return;
    }

    setSaving(true);
    try {
      const existing = selectedId
        ? sortedItems.find((c) => c.id === selectedId)
        : undefined;

      const cleanPdfUrl = form.planPdfUrl.trim() || undefined;
      const payload: Partial<Program> = {
        ...(selectedId ? { id: selectedId } : {}),
        title: form.title.trim(),
        description: form.description.trim(),
        level: form.level.trim() || "All Levels",
        category: form.category || activeCategories[0]?.id || "academic",
        subcategory: form.subcategory.trim() || (asDraft ? "General" : ""),
        curricula: sanitizeStringList(form.curricula, 10, 60),
        icon: form.icon,
        link: buildDefaultProgramWhatsappLink(form.contactNumber),
        duration: form.duration.trim() || undefined,
        prerequisites: form.prerequisites.trim() || undefined,
        classFormat: form.classFormat.trim() || undefined,
        targetAudience: form.targetAudience.trim() || undefined,
        customFields: sanitizeProgramCustomFields(form.customFields),
        cardPreviewSpecs: sanitizeCardPreviewSpecs(form.cardPreviewSpecs),
        highlights: sanitizeStringList(form.highlights, 6, 180),
        tutorIds:
          Array.isArray(form.tutorIds) && form.tutorIds.length > 0
            ? Array.from(new Set(form.tutorIds.filter(Boolean)))
            : undefined,
        sortOrder: existing?.sortOrder,
        planPdfUrl: cleanPdfUrl,
        planPdfPublicId: cleanPdfUrl
          ? form.planPdfPublicId.trim() || undefined
          : undefined,
        planPdfName: cleanPdfUrl ? form.planPdfName.trim() || undefined : undefined,
        planPdfSizeBytes: cleanPdfUrl ? form.planPdfSizeBytes : undefined,
        planPdfLabel: cleanPdfUrl ? form.planPdfLabel.trim() || undefined : undefined,
        isDraft: asDraft,
        isArchived: asDraft ? false : form.isArchived,
      };

      await adminFetch<{ ok: boolean }>("/api/admin/programs", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      await loadProgramsOnly();
      void refreshSummary(true);
      clearDraft(EMPTY_PROGRAM_EDITOR_DRAFT);
      setDrawerOpen(false);
      notifySuccess(
        asDraft
          ? "Program saved as draft."
          : selectedId
            ? "Program saved & published."
            : "Program published to catalog!"
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to save program.");
    } finally {
      setSaving(false);
    }
  };

  const previewProgram = useMemo<Program>(
    () => ({
      id: "preview-program",
      title: form.title.trim() || "Program Title",
      description: form.description.trim() || "Program description preview.",
      level: form.level.trim() || "All Levels",
      category: form.category,
      subcategory: form.subcategory.trim() || "Subject",
      curricula: sanitizeStringList(form.curricula, 10, 60),
      icon: form.icon,
      link: buildDefaultProgramWhatsappLink(form.contactNumber),
      duration: form.duration.trim() || undefined,
      prerequisites: form.prerequisites.trim() || undefined,
      classFormat: form.classFormat.trim() || undefined,
      targetAudience: form.targetAudience.trim() || undefined,
      customFields: sanitizeProgramCustomFields(form.customFields),
      cardPreviewSpecs: sanitizeCardPreviewSpecs(form.cardPreviewSpecs),
      highlights: sanitizeStringList(form.highlights, 6, 180),
      tutorIds:
        Array.isArray(form.tutorIds) && form.tutorIds.length > 0
          ? form.tutorIds
          : undefined,
      planPdfUrl: form.planPdfUrl.trim() || undefined,
      planPdfPublicId: form.planPdfPublicId.trim() || undefined,
      planPdfName: form.planPdfName.trim() || undefined,
      planPdfSizeBytes: form.planPdfSizeBytes,
      planPdfLabel: form.planPdfLabel.trim() || undefined,
      isArchived: form.isArchived,
    }),
    [form]
  );

  const allVisibleSelected =
    visibleItems.length > 0 && visibleItems.every((item) => selectedIds.includes(item.id));

  return (
    <AdminShell
      title="Programs Studio"
      subtitle="Tutoring, Courses & Learning Tracks"
      headerActions={
        activeTab === "programs" ? (
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Program</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCategoryCreateSignal((n) => n + 1)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Category</span>
          </button>
        )
      }
    >
      <div className="space-y-4">
        {/* Unified Studio Tab Bar: Programs | Categories */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-[0_6px_20px_-16px_rgba(0,40,85,0.16)] dark:border-white/10 dark:bg-[#111115] dark:shadow-none">
          <button
            type="button"
            onClick={() => setActiveTab("programs")}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:flex-none",
              activeTab === "programs"
                ? "bg-primary text-white shadow-sm dark:bg-accent dark:text-primary"
                : "text-slate-600 hover:bg-slate-100 hover:text-primary dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
            )}
          >
            <BookOpen className="h-4 w-4" />
            <span>Programs</span>
            <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] leading-none dark:bg-white/10">
              {counts.active}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("categories")}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:flex-none",
              activeTab === "categories"
                ? "bg-primary text-white shadow-sm dark:bg-accent dark:text-primary"
                : "text-slate-600 hover:bg-slate-100 hover:text-primary dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
            )}
          >
            <FolderKanban className="h-4 w-4" />
            <span>
              <span className="hidden sm:inline">Course </span>Categories
            </span>
            <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] leading-none dark:bg-white/10">
              {counts.activeCategories}
            </span>
          </button>
        </div>

        {activeTab === "categories" ? (
          <AdminCategoriesPanel
            categories={categories}
            courses={items}
            loading={loading}
            onReload={load}
            createSignal={categoryCreateSignal}
            onViewCategoryCourses={(categoryId) => {
              setCategoryFilter(categoryId);
              setStatusFilter("active");
              setActiveTab("programs");
            }}
          />
        ) : (
          <>
            {/* Filters + Search Bar */}
            <div className="space-y-2.5 rounded-2xl border border-slate-300/85 bg-white p-3.5 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:space-y-3 sm:p-4">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                <div
                  data-no-swipe="true"
                  className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
                >
                  {(
                    [
                      { id: "active", label: "Active", count: counts.active },
                      { id: "draft", label: "Drafts", count: counts.draft },
                      { id: "archived", label: "Archived", count: counts.archived },
                      { id: "all", label: "All", count: counts.all },
                    ] as const
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition",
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

                  <button
                    type="button"
                    onClick={toggleSelectAllVisible}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-primary/40 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
                  >
                    {allVisibleSelected ? (
                      <CheckSquare className="h-3.5 w-3.5 text-primary dark:text-accent" />
                    ) : (
                      <Square className="h-3.5 w-3.5" />
                    )}
                    <span>{allVisibleSelected ? "Unselect All" : "Select All"}</span>
                  </button>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <select
                    aria-label="Filter by program type"
                    value={typeFilter}
                    onChange={(e) => {
                      const nextType = e.target.value as TypeFilter;
                      setTypeFilter(nextType);
                      if (nextType === "tutoring") {
                        setCategoryFilter("all");
                      }
                    }}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-primary focus:border-accent focus:outline-none dark:border-white/15 dark:bg-[#09090b] dark:text-slate-100"
                  >
                    <option value="all">All Types</option>
                    <option value="tutoring">Academic Tutoring</option>
                    <option value="course">Courses</option>
                  </select>

                  {typeFilter !== "tutoring" ? (
                    <select
                      aria-label="Filter by course category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-primary focus:border-accent focus:outline-none dark:border-white/15 dark:bg-[#09090b] dark:text-slate-100"
                    >
                      <option value="all">
                        {typeFilter === "course"
                          ? "All Course Categories"
                          : "All Categories"}
                      </option>
                      {sortedCategories
                        .filter(
                          (cat) =>
                            typeFilter !== "course" ||
                            inferCategoryProgramType(cat) === "course"
                        )
                        .map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.title}
                          </option>
                        ))}
                    </select>
                  ) : null}

                  <select
                    aria-label="Filter by PDF plan"
                    value={pdfFilter}
                    onChange={(e) => setPdfFilter(e.target.value as PdfFilter)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-primary focus:border-accent focus:outline-none dark:border-white/15 dark:bg-[#09090b] dark:text-slate-100"
                  >
                    <option value="all">All PDFs ({counts.withPdf} attached)</option>
                    <option value="has-pdf">Has PDF Plan</option>
                    <option value="missing-pdf">Missing PDF Plan</option>
                  </select>

                  <div className="relative w-full sm:w-52">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search programs..."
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
              </div>
            </div>

            {/* Bulk Action Bar */}
            {selectedIds.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-accent/40 bg-amber-50/90 p-3 dark:border-accent/35 dark:bg-accent/10">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-extrabold text-white dark:bg-accent dark:text-primary">
                    {selectedIds.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-xs font-bold text-slate-600 hover:underline dark:text-slate-300"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Bulk move destination category"
                      value={bulkTargetCategory}
                      onChange={(e) => setBulkTargetCategory(e.target.value)}
                      className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-primary dark:border-white/15 dark:bg-[#09090b] dark:text-white"
                    >
                      {activeCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={bulkBusy || !bulkTargetCategory}
                      onClick={() => void runBulkAction({ category: bulkTargetCategory })}
                      className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-50 dark:bg-accent dark:text-primary"
                    >
                      Move
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void runBulkAction({ isDraft: false })}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 disabled:opacity-50 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    <span>Publish</span>
                  </button>

                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void runBulkAction({ isDraft: true })}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 disabled:opacity-50 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300"
                  >
                    <span>Set Draft</span>
                  </button>

                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void runBulkAction({ isArchived: true })}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-50 dark:border-white/15 dark:bg-[#111115] dark:text-slate-200"
                  >
                    <Archive className="h-3 w-3" />
                    <span>Archive</span>
                  </button>

                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void runBulkAction({ isArchived: false })}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-50 dark:border-white/15 dark:bg-[#111115] dark:text-slate-200"
                  >
                    <ArchiveRestore className="h-3 w-3" />
                    <span>Restore</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* Programs Grid */}
            {loading ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={`program-skel-${i}`}
                    className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#111115]"
                  />
                ))}
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center dark:border-white/15 dark:bg-[#111115]">
                <p className="text-sm font-bold text-primary dark:text-white">
                  No programs match this filter.
                </p>
                <button
                  type="button"
                  onClick={openCreateDrawer}
                  className="mt-3 rounded-full bg-accent px-5 py-2 text-xs font-extrabold text-primary"
                >
                  + Add Program
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {visibleItems.map((item, idx) => {
                  const catMeta = categoryMap.get(item.category);
                  const catTheme = getCategoryTheme(catMeta ?? { id: item.category });
                  const ProgramIcon = getProgramIcon(item.icon, item.category);
                  const isBusy = busyId === item.id;
                  const isSelected = selectedIds.includes(item.id);
                  const hasPdf = Boolean(item.planPdfUrl?.trim());
                  const customCount = item.customFields?.length ?? 0;

                  return (
                    <article
                      key={item.id}
                      className={cn(
                        "flex flex-col justify-between gap-3 rounded-2xl border bg-white p-4 shadow-[0_6px_20px_-16px_rgba(0,40,85,0.16)] transition dark:bg-[#111115] dark:shadow-none",
                        isSelected
                          ? "border-accent ring-2 ring-accent/25 dark:border-accent"
                          : "border-slate-200/90 dark:border-white/10"
                      )}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleSelect(item.id)}
                              aria-label={
                                isSelected
                                  ? `Deselect ${item.title}`
                                  : `Select ${item.title}`
                              }
                              className="text-slate-400 transition hover:text-primary dark:hover:text-accent"
                            >
                              {isSelected ? (
                                <CheckSquare className="h-4 w-4 text-primary dark:text-accent" />
                              ) : (
                                <Square className="h-4 w-4" />
                              )}
                            </button>
                            <span
                              className={cn(
                                "flex h-7 w-7 items-center justify-center rounded-lg",
                                catTheme.iconTileClassName
                              )}
                            >
                              <ProgramIcon className="h-3.5 w-3.5" />
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                                catTheme.badgeClassName
                              )}
                            >
                              {catMeta?.title ?? item.category}
                            </span>
                            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                              {inferProgramType(item, catMeta) === "tutoring"
                                ? "Tutoring"
                                : "Course"}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {hasPdf ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                <FileText className="h-2.5 w-2.5" />
                                <span>PDF</span>
                              </span>
                            ) : (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/5 dark:text-slate-400">
                                No PDF
                              </span>
                            )}
                            {customCount > 0 ? (
                              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary dark:bg-white/10 dark:text-slate-200">
                                +{customCount} specs
                              </span>
                            ) : null}
                            {(item.tutorIds?.length ?? 0) > 0 ? (
                              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                                {item.tutorIds!.length}{" "}
                                {item.tutorIds!.length === 1 ? "teacher" : "teachers"}
                              </span>
                            ) : null}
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
                        </div>

                        <h3 className="mt-2.5 font-display text-sm font-extrabold text-primary dark:text-white sm:text-base">
                          {item.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {item.description}
                        </p>
                      </div>

                      <div className="space-y-2.5 border-t border-slate-200/70 pt-3 dark:border-white/10">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(item)}
                            className="inline-flex min-h-[34px] items-center rounded-full bg-primary px-3.5 text-xs font-bold text-white dark:bg-accent dark:text-primary"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewModalProgram(item)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-slate-200 px-2.5 text-xs font-bold text-slate-700 dark:border-white/15 dark:text-slate-200"
                          >
                            <Eye className="h-3 w-3" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDuplicateDrawer(item)}
                            title="Duplicate program"
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-slate-200 px-2.5 text-xs font-bold text-slate-600 dark:border-white/15 dark:text-slate-300"
                          >
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </button>

                          {canReorder ? (
                            <div className="inline-flex items-center overflow-hidden rounded-full border border-slate-200 dark:border-white/15">
                              <button
                                type="button"
                                disabled={isBusy || idx === 0}
                                onClick={() => void moveProgramOrder(idx, -1)}
                                aria-label={`Move ${item.title} up`}
                                className="flex h-[32px] w-7 items-center justify-center text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-white/10"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isBusy || idx === visibleItems.length - 1}
                                onClick={() => void moveProgramOrder(idx, 1)}
                                aria-label={`Move ${item.title} down`}
                                className="flex h-[32px] w-7 items-center justify-center border-l border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            </div>
                          ) : null}

                          {!item.isArchived ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void toggleDraft(item)}
                              className={cn(
                                "inline-flex min-h-[34px] items-center rounded-full border px-2.5 text-xs font-bold disabled:opacity-50",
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
                            onClick={() => void toggleArchive(item)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-slate-200 px-2.5 text-xs font-bold text-slate-600 disabled:opacity-50 dark:border-white/15 dark:text-slate-300"
                          >
                            {item.isArchived ? (
                              <ArchiveRestore className="h-3 w-3" />
                            ) : (
                              <Archive className="h-3 w-3" />
                            )}
                            <span className="hidden sm:inline">
                              {item.isArchived ? "Restore" : "Archive"}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void removeItem(item)}
                            aria-label={`Delete ${item.title}`}
                            className="ml-auto inline-flex min-h-[34px] items-center gap-1 rounded-full border border-red-200 px-2.5 text-xs font-bold text-red-700 disabled:opacity-50 dark:border-red-500/35 dark:text-red-300"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-slate-400 dark:text-slate-500">
                            Quick Move Track:
                          </span>
                          <select
                            aria-label={`Move ${item.title} to another category`}
                            disabled={isBusy}
                            value={item.category}
                            onChange={(e) => void quickMoveCategory(item, e.target.value)}
                            className="max-w-[190px] truncate rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-primary focus:border-accent focus:outline-none dark:border-white/15 dark:bg-[#09090b] dark:text-slate-200"
                          >
                            {sortedCategories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Slide-Over Program Editor Drawer */}
      <AdminEditorDrawer
        open={drawerOpen}
        title={selectedId ? "Edit Program" : "Add Program"}
        subtitle="Catalog Record"
        headerExtra={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowCardPreview((prev) => !prev)}
              className={cn(
                "inline-flex h-9 items-center rounded-full border px-2.5 text-[11px] font-bold transition",
                showCardPreview
                  ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                  : "border-slate-300 bg-white text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              )}
            >
              Card
            </button>
            <button
              type="button"
              onClick={() => setPreviewModalProgram(previewProgram)}
              aria-label="Preview program modal"
              className="inline-flex h-9 items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-primary transition hover:border-primary/40 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Preview</span>
            </button>
          </div>
        }
        restoredFromDraft={!selectedId && restoredFromDraft}
        onDiscardDraft={() => clearDraft(EMPTY_PROGRAM_EDITOR_DRAFT)}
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
                  : "Publish Program"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {showCardPreview ? (
            <div className="rounded-2xl border border-slate-200 bg-[#f4f7fb] p-3 dark:border-white/10 dark:bg-black">
              <ProgramCard
                program={previewProgram}
                categoryMeta={categoryMap.get(form.category)}
                showCategoryLabel
                onViewDetails={setPreviewModalProgram}
              />
            </div>
          ) : null}

          <ProgramEditorFields
            form={form}
            setForm={setForm}
            categories={sortedCategories}
            availableTutors={tutors}
            onNotifySuccess={notifySuccess}
            onNotifyError={notifyError}
          />
        </div>
      </AdminEditorDrawer>

      <ProgramModal
        program={previewModalProgram}
        categoryMeta={
          previewModalProgram ? categoryMap.get(previewModalProgram.category) : undefined
        }
        tutors={tutors}
        onClose={() => setPreviewModalProgram(null)}
      />
    </AdminShell>
  );
}

export default function AdminProgramsPage() {
  return (
    <Suspense fallback={null}>
      <AdminProgramsContent />
    </Suspense>
  );
}
