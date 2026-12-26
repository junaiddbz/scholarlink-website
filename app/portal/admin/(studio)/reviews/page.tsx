"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  Film,
  Image as ImageIcon,
  Link2,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminDrawerSection,
  AdminEditorDrawer,
} from "@/components/admin/admin-editor-drawer";
import { ReviewInvitesPanel } from "@/components/admin/review-invites-panel";
import { useAdminContext } from "@/components/admin/admin-context";
import { adminFetch } from "@/lib/admin-client";
import {
  readAdminCache,
  useAdminDraft,
  usePersistedState,
  writeAdminCache,
} from "@/lib/admin-persistence";
import { ReviewCard } from "@/components/reviews/review-card";
import { ReviewModal } from "@/components/reviews/review-modal";
import { useCatalogData } from "@/hooks/use-catalog-data";
import { useTutorsData } from "@/hooks/use-tutors-data";
import { getTutorName } from "@/lib/tutors";
import type {
  ReviewItem,
  ReviewMediaType,
  ReviewSource,
} from "@/lib/reviews";

type QueueTab = "pending" | "published" | "all";

const EMPTY_FORM: ReviewItem = {
  id: "",
  authorName: "",
  authorRole: "Parent",
  location: null,
  program: "",
  courseId: null,
  courseTitle: null,
  teacherId: null,
  teacherName: null,
  content: "",
  rating: 5,
  teacherRating: null,
  source: "manual",
  mediaType: "none",
  mediaUrl: null,
  mediaStoragePath: null,
  isVerifiedGoogle: false,
  isInvitedFamily: false,
  showEmailPublicly: false,
  publicEmail: null,
  isPublished: true,
  isFeatured: false,
};

function formatShortDate(iso?: string) {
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

function AdminReviewsContent() {
  const searchParams = useSearchParams();
  const openInviteParam = searchParams.get("invite") === "1";

  const { refreshSummary, notifySuccess, notifyError } = useAdminContext();
  const { programs: courses } = useCatalogData();
  const { leadTutors, subjectTutors } = useTutorsData();
  const allTutors = useMemo(
    () => [...leadTutors, ...subjectTutors],
    [leadTutors, subjectTutors]
  );

  const [items, setItems] = useState<ReviewItem[]>(() => {
    return readAdminCache<ReviewItem[]>("reviews_list", 180_000) ?? [];
  });
  const [loading, setLoading] = useState(() => items.length === 0);

  const [activeTab, setActiveTab] = usePersistedState<QueueTab>("reviews_tab", "pending");
  const [searchQuery, setSearchQuery] = usePersistedState<string>("reviews_search", "");

  const {
    draft: form,
    setDraft: setForm,
    loadRecord,
    clearDraft,
    restoredFromDraft,
  } = useAdminDraft<ReviewItem>("review_editor", EMPTY_FORM);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [showCardPreview, setShowCardPreview] = useState(false);
  const [previewModalReview, setPreviewModalReview] = useState<ReviewItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Private Family Invite Generator panel toggle
  const [showInvitePanel, setShowInvitePanel] = useState(openInviteParam);

  useEffect(() => {
    if (openInviteParam) {
      setShowInvitePanel(true);
    }
  }, [openInviteParam]);

  const load = async () => {
    try {
      const json = await adminFetch<{ data: ReviewItem[] }>("/api/admin/reviews", {
        cache: "no-store",
      });
      const fetched = json.data ?? [];
      fetched.sort((a, b) => {
        const aTime = Date.parse(a.createdAt ?? a.updatedAt ?? "") || 0;
        const bTime = Date.parse(b.createdAt ?? b.updatedAt ?? "") || 0;
        return bTime - aTime;
      });
      setItems(fetched);
      writeAdminCache("reviews_list", fetched);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pendingItems = useMemo(() => items.filter((item) => !item.isPublished), [items]);
  const publishedItems = useMemo(() => items.filter((item) => item.isPublished), [items]);

  const visibleItems = useMemo(() => {
    const base =
      activeTab === "pending"
        ? pendingItems
        : activeTab === "published"
        ? publishedItems
        : items;

    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return base;
    }

    return base.filter((item) => {
      const haystack = `${item.authorName} ${item.authorRole} ${item.reviewerEmail ?? ""} ${item.courseTitle ?? ""} ${item.program} ${item.teacherName ?? ""} ${item.location ?? ""} ${item.content}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [activeTab, items, pendingItems, publishedItems, searchQuery]);

  const openCreateDrawer = () => {
    setSelectedId("");
    setShowCardPreview(false);
    if (!restoredFromDraft || form.id) {
      clearDraft(EMPTY_FORM);
    }
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: ReviewItem) => {
    setSelectedId(item.id);
    setShowCardPreview(false);
    loadRecord({ ...EMPTY_FORM, ...item });
    setDrawerOpen(true);
  };

  const quickUpdateStatus = async (
    item: ReviewItem,
    patch: { isPublished: boolean; isFeatured: boolean },
    successLabel: string
  ) => {
    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/reviews", {
        method: "POST",
        body: JSON.stringify({
          ...item,
          isPublished: patch.isPublished,
          isFeatured: patch.isFeatured,
        }),
      });
      await load();
      void refreshSummary(true);
      notifySuccess(successLabel);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to update review.");
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (item: ReviewItem) => {
    const promptText = item.isPublished
      ? "Delete this published review permanently? Any attached uploaded photo/video will also be removed."
      : "Reject and permanently delete this pending review? Any attached uploaded photo/video will also be removed.";

    if (!window.confirm(promptText)) {
      return;
    }

    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/reviews", {
        method: "DELETE",
        body: JSON.stringify({ id: item.id }),
      });
      await load();
      void refreshSummary(true);
      if (selectedId === item.id) {
        setDrawerOpen(false);
        clearDraft(EMPTY_FORM);
      }
      notifySuccess(
        item.isPublished ? "Review deleted." : "Pending review rejected and removed."
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to delete review.");
    } finally {
      setBusyId(null);
    }
  };

  const isFormValid =
    Boolean(form.authorName.trim()) &&
    Boolean(form.authorRole.trim()) &&
    Boolean(form.program.trim() || form.courseTitle?.trim()) &&
    Boolean(form.content.trim());

  const commitSave = async () => {
    if (!isFormValid) {
      notifyError("Please fill in Author Name, Course/Program, and Review content.");
      return;
    }

    setSaving(true);
    try {
      const resolvedProgram = form.courseTitle?.trim() || form.program.trim();
      const payload: Partial<ReviewItem> = {
        ...(selectedId ? { id: selectedId } : {}),
        authorName: form.authorName.trim(),
        authorRole: form.authorRole.trim(),
        location: form.location?.trim() || null,
        program: resolvedProgram,
        courseId: form.courseId ?? null,
        courseTitle: form.courseTitle?.trim() || resolvedProgram || null,
        teacherId: form.teacherId ?? null,
        teacherName: form.teacherName?.trim() || null,
        content: form.content.trim(),
        rating: form.rating,
        teacherRating: form.teacherName?.trim() ? form.teacherRating ?? 5 : null,
        source: form.source,
        mediaType: form.mediaType,
        mediaUrl: form.mediaUrl?.trim() || null,
        mediaStoragePath: form.mediaStoragePath ?? null,
        isVerifiedGoogle: form.isVerifiedGoogle ?? false,
        isInvitedFamily: form.isInvitedFamily ?? false,
        showEmailPublicly: form.showEmailPublicly ?? false,
        publicEmail: form.showEmailPublicly ? (form.publicEmail ?? form.reviewerEmail ?? null) : null,
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
      };

      await adminFetch<{ ok: boolean }>("/api/admin/reviews", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      await load();
      void refreshSummary(true);
      clearDraft(EMPTY_FORM);
      setDrawerOpen(false);
      notifySuccess(selectedId ? "Review updated." : "Manual review created.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to save review.");
    } finally {
      setSaving(false);
    }
  };

  const previewItem = useMemo<ReviewItem>(
    () => ({
      ...form,
      id: selectedId || "preview-review",
      authorName: form.authorName.trim() || "Anonymous",
      authorRole: form.authorRole.trim() || "Parent",
      program: form.courseTitle?.trim() || form.program.trim() || "Program",
      content: form.content.trim() || "Review content",
    }),
    [form, selectedId]
  );

  return (
    <AdminShell
      title="Reviews"
      subtitle="Moderation & Invites"
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInvitePanel((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Invite Family</span>
          </button>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Collapsible Private Family Invite Generator */}
        {showInvitePanel ? (
          <ReviewInvitesPanel
            courses={courses}
            tutors={allTutors}
            onClose={() => setShowInvitePanel(false)}
          />
        ) : null}

        {/* Sticky Filter Bar: Persisted Queue Tabs + Search */}
        <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-300/85 bg-white p-3.5 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-4">
          <div
            data-no-swipe="true"
            className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            {(
              [
                { id: "pending", label: "Pending", count: pendingItems.length, alert: pendingItems.length > 0 },
                { id: "published", label: "Published", count: publishedItems.length, alert: false },
                { id: "all", label: "All", count: items.length, alert: false },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? tab.id === "pending"
                        ? "border-amber-500 bg-amber-500 text-primary"
                        : "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-primary/40 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  }`}
                >
                  {tab.alert && !active ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                  ) : null}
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
              placeholder="Search name, course, teacher..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-accent focus:outline-none dark:border-white/15 dark:bg-[#09090b] dark:text-slate-100"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:text-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Review Cards Feed */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={`rev-skel-${i}`}
                className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#111115]"
              />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center dark:border-white/15 dark:bg-[#111115]">
            <p className="text-sm font-bold text-primary dark:text-white">
              {activeTab === "pending" && !searchQuery
                ? "All caught up — zero pending reviews!"
                : "No matching reviews found."}
            </p>
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-3 rounded-full border border-slate-300 px-4 py-1.5 text-xs font-bold text-primary dark:border-white/15 dark:text-slate-200"
              >
                Clear search
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {visibleItems.map((item) => {
              const isBusy = busyId === item.id;
              const submittedDate = formatShortDate(item.createdAt ?? item.updatedAt);
              const hasMedia = Boolean(item.mediaUrl && item.mediaType !== "none");

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-4 shadow-[0_6px_20px_-16px_rgba(0,40,85,0.16)] dark:shadow-none sm:p-5 ${
                    !item.isPublished
                      ? "border-amber-300 bg-amber-50/40 dark:border-amber-500/35 dark:bg-amber-500/5"
                      : "border-slate-200/90 bg-white dark:border-white/10 dark:bg-[#111115]"
                  }`}
                >
                  {/* Top Meta */}
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-extrabold text-primary dark:text-white">
                          {item.authorName}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-white/10 dark:text-slate-300">
                          {item.authorRole}
                        </span>
                        {!item.isPublished ? (
                          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                            Pending
                          </span>
                        ) : null}
                        {item.isFeatured ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase text-accent-dark dark:text-accent">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            Featured
                          </span>
                        ) : null}
                        {item.isInvitedFamily ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            <ShieldCheck className="h-3 w-3" />
                            Invited
                          </span>
                        ) : item.isVerifiedGoogle ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            <ShieldCheck className="h-3 w-3" />
                            Google
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {item.reviewerEmail ? (
                          <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                            {item.reviewerEmail}
                            {item.showEmailPublicly ? " (public)" : " (private)"}
                          </span>
                        ) : null}
                        {item.location ? <span>• {item.location}</span> : null}
                        {submittedDate ? <span>• {submittedDate}</span> : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                        <Star className="h-3 w-3 fill-current" />
                        Course {item.rating}/5
                      </span>
                      {item.teacherRating ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
                          <Star className="h-3 w-3 fill-current" />
                          Teacher {item.teacherRating}/5
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Course / Teacher / Media Tags */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-bold text-primary dark:bg-white/10 dark:text-slate-100">
                      {item.courseTitle || item.program}
                    </span>
                    {item.teacherName ? (
                      <span className="rounded-full bg-accent/15 px-2.5 py-0.5 font-bold text-accent-dark dark:text-accent">
                        Mentor: {item.teacherName}
                      </span>
                    ) : null}
                    {hasMedia ? (
                      <button
                        type="button"
                        onClick={() => setPreviewModalReview(item)}
                        className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-white px-2.5 py-0.5 font-bold text-primary dark:border-white/20 dark:bg-white/5 dark:text-accent"
                      >
                        {item.mediaType === "video" ? (
                          <Film className="h-3 w-3" />
                        ) : (
                          <ImageIcon className="h-3 w-3" />
                        )}
                        <span>Inspect {item.mediaType === "video" ? "Video" : "Photo"}</span>
                      </button>
                    ) : null}
                  </div>

                  {/* Review Copy */}
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                    &ldquo;{item.content}&rdquo;
                  </p>

                  {/* Thumb-Friendly Action Row */}
                  <div className="mt-3.5 space-y-2 border-t border-slate-200/70 pt-3 dark:border-white/10 sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:space-y-0">
                    {!item.isPublished ? (
                      <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void quickUpdateStatus(
                              item,
                              { isPublished: true, isFeatured: false },
                              `Approved & published review by ${item.authorName}.`
                            )
                          }
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void quickUpdateStatus(
                              item,
                              { isPublished: true, isFeatured: true },
                              `Approved & featured review by ${item.authorName}.`
                            )
                          }
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-bold text-primary transition hover:bg-accent-light disabled:opacity-50"
                        >
                          <Star className="h-3.5 w-3.5 fill-current" />
                          <span>Approve &amp; Feature</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void quickUpdateStatus(
                              item,
                              { isPublished: true, isFeatured: !item.isFeatured },
                              item.isFeatured
                                ? "Removed from homepage featured."
                                : "Marked as featured on homepage."
                            )
                          }
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                        >
                          <Star className="h-3 w-3" />
                          <span>{item.isFeatured ? "Unfeature" : "Feature"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void quickUpdateStatus(
                              item,
                              { isPublished: false, isFeatured: false },
                              "Moved review back to Pending."
                            )
                          }
                          className="inline-flex min-h-[36px] items-center rounded-full border border-slate-200 px-3 text-xs font-bold text-slate-600 dark:border-white/15 dark:text-slate-300"
                        >
                          Unpublish
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                      <button
                        type="button"
                        onClick={() => setPreviewModalReview(item)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-slate-200 px-3 text-xs font-bold text-slate-700 dark:border-white/15 dark:text-slate-200"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Preview</span>
                      </button>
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
                        onClick={() => void removeItem(item)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-red-200 px-3 text-xs font-bold text-red-700 dark:border-red-500/35 dark:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>{item.isPublished ? "Delete" : "Reject"}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Slide-Over Mobile Bottom Sheet / Desktop Right Drawer */}
      <AdminEditorDrawer
        open={drawerOpen}
        title={selectedId ? "Edit Review" : "Add Review"}
        subtitle={selectedId ? `Editing ${form.authorName || "Review"}` : "New Testimonial"}
        headerExtra={
          <button
            type="button"
            onClick={() => setShowCardPreview((prev) => !prev)}
            className={`inline-flex h-9 items-center gap-1 rounded-full border px-3 text-[11px] font-bold transition ${
              showCardPreview
                ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                : "border-slate-300 bg-white text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{showCardPreview ? "Hide" : "Preview"}</span>
          </button>
        }
        restoredFromDraft={!selectedId && restoredFromDraft}
        onDiscardDraft={() => clearDraft(EMPTY_FORM)}
        onClose={() => setDrawerOpen(false)}
        footer={
          <button
            type="button"
            disabled={!isFormValid || saving}
            onClick={() => void commitSave()}
            className="flex min-h-[42px] w-full items-center justify-center rounded-full bg-accent px-6 text-xs font-extrabold text-primary transition hover:bg-accent-light disabled:opacity-50"
          >
            {saving ? "Saving..." : selectedId ? "Save Changes" : "Save Review"}
          </button>
        }
      >
        <div className="space-y-4">
          {showCardPreview ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-[#09090b]">
              <ReviewCard review={previewItem} onReadMore={setPreviewModalReview} />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Author Name *
              </label>
              <input
                className="form-field w-full"
                placeholder="e.g., Ayesha R."
                value={form.authorName}
                onChange={(e) => setForm((prev) => ({ ...prev, authorName: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Role *
              </label>
              <select
                className="form-field w-full"
                value={form.authorRole}
                onChange={(e) => setForm((prev) => ({ ...prev, authorRole: e.target.value }))}
              >
                <option value="Parent">Parent</option>
                <option value="Student">Student</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Location (Optional)
            </label>
            <input
              className="form-field w-full"
              placeholder="e.g., Dubai, UAE or London, UK"
              value={form.location ?? ""}
              onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Link Firestore Course
              </label>
              <select
                className="form-field w-full"
                value={form.courseId ?? ""}
                onChange={(e) => {
                  const id = e.target.value || null;
                  const matched = courses.find((c) => c.id === id);
                  setForm((prev) => ({
                    ...prev,
                    courseId: id,
                    courseTitle: matched?.title ?? prev.courseTitle,
                    program: matched?.title ?? prev.program,
                  }));
                }}
              >
                <option value="">Optional dropdown</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Program / Course Label *
              </label>
              <input
                className="form-field w-full"
                placeholder="Course name"
                value={form.program}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    program: e.target.value,
                    courseTitle: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Teacher
              </label>
              <select
                className="form-field w-full"
                value={form.teacherId ?? ""}
                onChange={(e) => {
                  const id = e.target.value || null;
                  const matched = allTutors.find((m) => m.id === id);
                  setForm((prev) => ({
                    ...prev,
                    teacherId: id,
                    teacherName: matched ? getTutorName(matched) : null,
                    teacherRating: id ? prev.teacherRating ?? 5 : null,
                  }));
                }}
              >
                <option value="">General</option>
                {allTutors.map((member) => (
                  <option key={member.id} value={member.id}>
                    {getTutorName(member)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Program Rating
              </label>
              <select
                className="form-field w-full"
                value={form.rating}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    rating: Number(e.target.value) as ReviewItem["rating"],
                  }))
                }
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} ★
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Teacher Rating
              </label>
              <select
                className="form-field w-full disabled:opacity-50"
                disabled={!form.teacherName}
                value={form.teacherRating ?? 5}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    teacherRating: Number(e.target.value) as ReviewItem["rating"],
                  }))
                }
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} ★
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Review Content *
            </label>
            <textarea
              className="form-field min-h-[120px] w-full"
              placeholder="Write review feedback..."
              value={form.content}
              onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
            />
          </div>

          <AdminDrawerSection
            title="Media, Source & Visibility"
            description="Photo/video attachment, source tag & homepage featuring"
            badge={
              form.isFeatured
                ? "Featured"
                : form.isPublished
                ? "Published"
                : "Pending"
            }
            defaultOpen={form.mediaType !== "none"}
          >
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Source
                </label>
                <select
                  className="form-field w-full"
                  value={form.source}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      source: e.target.value as ReviewSource,
                    }))
                  }
                >
                  <option value="manual">Manual</option>
                  <option value="submitted">Submitted</option>
                  <option value="google">Google</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Media Type
                </label>
                <select
                  className="form-field w-full"
                  value={form.mediaType}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      mediaType: e.target.value as ReviewMediaType,
                    }))
                  }
                >
                  <option value="none">No Media</option>
                  <option value="photo">Photo</option>
                  <option value="video">Video</option>
                </select>
              </div>
            </div>

            {form.mediaType !== "none" ? (
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Media URL
                </label>
                <input
                  className="form-field w-full"
                  placeholder="Cloudinary URL or YouTube/Shorts link"
                  value={form.mediaUrl ?? ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, mediaUrl: e.target.value }))}
                />
              </div>
            ) : null}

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
                  checked={form.isFeatured}
                  onChange={(e) => setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                />
                Featured on Homepage
              </label>
              {form.reviewerEmail ? (
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(form.showEmailPublicly)}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        showEmailPublicly: e.target.checked,
                        publicEmail: e.target.checked
                          ? prev.publicEmail ?? prev.reviewerEmail ?? null
                          : null,
                      }))
                    }
                  />
                  Show Email Publicly
                </label>
              ) : null}
            </div>
          </AdminDrawerSection>
        </div>
      </AdminEditorDrawer>

      <ReviewModal
        review={previewModalReview}
        onClose={() => setPreviewModalReview(null)}
      />
    </AdminShell>
  );
}

export default function AdminReviewsPage() {
  return (
    <Suspense fallback={null}>
      <AdminReviewsContent />
    </Suspense>
  );
}
