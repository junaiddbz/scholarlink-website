"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminDrawerSection,
  AdminEditorDrawer,
} from "@/components/admin/admin-editor-drawer";
import { useAdminContext } from "@/components/admin/admin-context";
import { adminFetch } from "@/lib/admin-client";
import {
  readAdminCache,
  useAdminDraft,
  usePersistedState,
  writeAdminCache,
} from "@/lib/admin-persistence";
import { TutorModal } from "@/components/tutors/tutor-modal";
import { TutorPortfolioFields } from "@/components/tutors/tutor-portfolio-fields";
import { compressImageIfNeeded } from "@/components/reviews/review-form-helpers";
import type { TutorCvImage } from "@/lib/tutors";
import { TutorApplicationsPanel } from "@/components/admin/tutor-applications-panel";
import { TutorSubmissionsPanel } from "@/components/admin/tutor-submissions-panel";
import {
  draftFromMember,
  draftFromSubmission,
  EMPTY_TUTOR_DRAFT as EMPTY_DRAFT,
  type TutorDraft,
} from "@/lib/admin-tutor-draft";
import type {
  TutorApplication,
  TutorContactPreference,
  TutorGender,
  TutorGroup,
  TutorMember,
  TutorSubmission,
  TutorTeachingMode,
} from "@/lib/tutors";
import { PORTAL_ROUTES } from "@/lib/portal-routes";
import {
  getTutorDegree,
  getTutorImage,
  getTutorName,
  getTutorRole,
  isLeadTutor,
  sortTutorsByRank,
} from "@/lib/tutors";

type TutorFilter =
  | "applications"
  | "pending"
  | "active"
  | "draft"
  | "leads"
  | "subjects"
  | "archived";

function AdminTutorsContent() {
  const searchParams = useSearchParams();
  const openNewParam = searchParams.get("new") === "1";
  const tabParam = searchParams.get("tab");

  const { refreshSummary, notifySuccess, notifyError } = useAdminContext();

  const [items, setItems] = useState<TutorMember[]>(() => {
    return readAdminCache<TutorMember[]>("tutors_list", 180_000) ?? [];
  });
  const [submissions, setSubmissions] = useState<TutorSubmission[]>(() => {
    return readAdminCache<TutorSubmission[]>("tutor_submissions", 180_000) ?? [];
  });
  const [applications, setApplications] = useState<TutorApplication[]>(() => {
    return readAdminCache<TutorApplication[]>("tutor_applications", 180_000) ?? [];
  });
  const [loading, setLoading] = useState(() => items.length === 0);

  const [filter, setFilter] = usePersistedState<TutorFilter>("tutors_filter", "active");
  const [searchQuery, setSearchQuery] = usePersistedState<string>("tutors_search", "");

  const [portalOpen, setPortalOpen] = useState(false);
  const [copiedPortal, setCopiedPortal] = useState(false);

  const {
    draft: form,
    setDraft: setForm,
    loadRecord,
    clearDraft,
    restoredFromDraft,
  } = useAdminDraft<TutorDraft>("tutor_editor", EMPTY_DRAFT);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [reviewingSubmissionId, setReviewingSubmissionId] = useState<string | null>(null);
  const [invitedEmailSuccess, setInvitedEmailSuccess] = useState<string | null>(null);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [previewModalTutor, setPreviewModalTutor] = useState<TutorMember | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = async () => {
    try {
      const [tutorsRes, subRes, appRes] = await Promise.all([
        adminFetch<{ data?: TutorMember[] }>("/api/admin/tutors", {
          cache: "no-store",
        }),
        adminFetch<{ data?: TutorSubmission[] }>("/api/admin/tutor-submissions", {
          cache: "no-store",
        }).catch(() => ({ data: [] as TutorSubmission[] })),
        adminFetch<{ data?: TutorApplication[] }>("/api/admin/tutor-applications", {
          cache: "no-store",
        }).catch(() => ({ data: [] as TutorApplication[] })),
      ]);

      const fetched = tutorsRes.data ?? [];
      const fetchedSubs = subRes.data ?? [];
      const fetchedApps = appRes.data ?? [];
      setItems(fetched);
      setSubmissions(fetchedSubs);
      setApplications(fetchedApps);
      writeAdminCache("tutors_list", fetched);
      writeAdminCache("tutor_submissions", fetchedSubs);
      writeAdminCache("tutor_applications", fetchedApps);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to load tutors.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tabParam === "pending") {
      setFilter("pending");
    } else if (tabParam === "applications") {
      setFilter("applications");
    }
  }, [tabParam, setFilter]);

  useEffect(() => {
    if (openNewParam) {
      setSelectedId("");
      setReviewingSubmissionId(null);
      setDrawerOpen(true);
    }
  }, [openNewParam]);

  const portalUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://scholarlinktutors.com";
    return `${origin}${PORTAL_ROUTES.tutor}`;
  }, []);

  const handleCopyPortal = async () => {
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopiedPortal(true);
      notifySuccess("Tutor Portal link copied!");
      window.setTimeout(() => setCopiedPortal(false), 2200);
    } catch {
      notifyError("Unable to copy automatically — please copy from the field.");
    }
  };

  const pendingSubmissions = useMemo(
    () => submissions.filter((s) => s.status === "pending"),
    [submissions]
  );

  const historySubmissions = useMemo(
    () => submissions.filter((s) => s.status !== "pending").slice(0, 12),
    [submissions]
  );

  const newApplicationsCount = useMemo(
    () => applications.filter((a) => a.status === "new").length,
    [applications]
  );

  const counts = useMemo(() => {
    let active = 0;
    let draft = 0;
    let leads = 0;
    let subjects = 0;
    let archived = 0;
    for (const item of items) {
      if (item.isArchived) {
        archived += 1;
      } else if (item.isDraft) {
        draft += 1;
      } else {
        active += 1;
        if (isLeadTutor(item)) leads += 1;
        else subjects += 1;
      }
    }
    return {
      applications: applications.length,
      newApplications: newApplicationsCount,
      pending: pendingSubmissions.length,
      active,
      draft,
      leads,
      subjects,
      archived,
    };
  }, [applications.length, items, newApplicationsCount, pendingSubmissions.length]);

  const tutorsById = useMemo(() => {
    const map = new Map<string, TutorMember>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (filter === "active" && (item.isArchived || item.isDraft)) return false;
      if (filter === "draft" && (item.isArchived || !item.isDraft)) return false;
      if (filter === "leads" && (item.isArchived || item.isDraft || !isLeadTutor(item))) return false;
      if (filter === "subjects" && (item.isArchived || item.isDraft || isLeadTutor(item))) return false;
      if (filter === "archived" && !item.isArchived) return false;
      if (q) {
        const hay = `${getTutorName(item)} ${getTutorRole(item)} ${getTutorDegree(item)} ${(item.expertise ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortTutorsByRank(filtered);
  }, [filter, items, searchQuery]);

  const canReorder = filter === "active" && !searchQuery.trim() && visibleItems.length > 1;

  const moveTutorOrder = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= visibleItems.length) return;

    const reordered = [...visibleItems];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    const orderedIds = reordered.map((t) => t.id);
    const rankMap = new Map(orderedIds.map((id, idx) => [id, idx]));

    // Optimistic rank update
    setItems((prev) =>
      prev.map((t) =>
        rankMap.has(t.id) ? { ...t, sortOrder: rankMap.get(t.id) } : t
      )
    );
    setBusyId(moved.id);

    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutors", {
        method: "PATCH",
        body: JSON.stringify({ action: "reorder", orderedIds }),
      });
      await load();
      notifySuccess("Tutor ranking updated.");
    } catch (err) {
      await load();
      notifyError(err instanceof Error ? err.message : "Failed to update tutor order.");
    } finally {
      setBusyId(null);
    }
  };

  const openCreateDrawer = () => {
    setSelectedId("");
    setReviewingSubmissionId(null);
    if (!restoredFromDraft || form.id) {
      clearDraft({ ...EMPTY_DRAFT, autoApproveEdits: true });
    }
    setInvitedEmailSuccess(null);
    setCopiedInviteLink(false);
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: TutorMember) => {
    setSelectedId(item.id);
    setReviewingSubmissionId(null);
    setInvitedEmailSuccess(null);
    loadRecord(draftFromMember(item));
    setDrawerOpen(true);
  };

  const openSubmissionInDrawer = (submission: TutorSubmission) => {
    const targetId = submission.targetTutorId ?? submission.targetFacultyId ?? null;
    const existing = targetId ? tutorsById.get(targetId) ?? null : null;
    setSelectedId(existing?.id ?? "");
    setReviewingSubmissionId(submission.id);
    setInvitedEmailSuccess(null);
    loadRecord(draftFromSubmission(submission, existing));
    setDrawerOpen(true);
  };

  const approveSubmissionDirect = async (submission: TutorSubmission) => {
    setBusyId(submission.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutor-submissions", {
        method: "POST",
        body: JSON.stringify({ id: submission.id, action: "approve" }),
      });
      await load();
      void refreshSummary(true);
      notifySuccess(
        submission.submissionType === "new"
          ? `${submission.proposed.name} added to live tutors!`
          : `${submission.proposed.name}'s profile updated!`
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to approve submission.");
    } finally {
      setBusyId(null);
    }
  };

  const rejectSubmission = async (submission: TutorSubmission) => {
    if (!window.confirm(`Reject this submission from ${submission.proposed.name}?`)) {
      return;
    }
    setBusyId(submission.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutor-submissions", {
        method: "POST",
        body: JSON.stringify({ id: submission.id, action: "reject" }),
      });
      await load();
      void refreshSummary(true);
      notifySuccess("Submission rejected.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to reject submission.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteSubmissionRecord = async (submission: TutorSubmission) => {
    setBusyId(submission.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutor-submissions", {
        method: "DELETE",
        body: JSON.stringify({ id: submission.id }),
      });
      await load();
      void refreshSummary(true);
      notifySuccess("History record removed.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to delete record.");
    } finally {
      setBusyId(null);
    }
  };

  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (!file.type.startsWith("image/")) {
      notifyError("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notifyError("Photo must be under 5 MB.");
      return;
    }

    setUploadingPhoto(true);
    try {
      const signJson = await adminFetch<{
        ok: boolean;
        data: {
          uploadUrl: string;
          apiKey: string;
          timestamp: number;
          folder: string;
          signature: string;
        };
      }>("/api/admin/sign-upload", { method: "POST" });

      const { uploadUrl, apiKey, timestamp, folder, signature } = signJson.data;
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", apiKey);
      formData.append("timestamp", String(timestamp));
      formData.append("folder", folder);
      formData.append("signature", signature);

      const uploadRes = await fetch(uploadUrl, { method: "POST", body: formData });
      const uploadJson = (await uploadRes.json()) as {
        secure_url?: string;
        error?: { message?: string };
      };
      if (!uploadRes.ok || !uploadJson.secure_url) {
        throw new Error(uploadJson.error?.message || "Cloudinary upload failed.");
      }

      setForm((prev) => ({ ...prev, image: uploadJson.secure_url! }));
      notifySuccess("Profile photo uploaded!");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Could not upload photo.");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleAdminCvUpload = async (file: File): Promise<TutorCvImage | null> => {
    const compressed = await compressImageIfNeeded(file);
    const signJson = await adminFetch<{
      ok: boolean;
      data: {
        uploadUrl: string;
        apiKey: string;
        timestamp: number;
        folder: string;
        signature: string;
      };
    }>("/api/admin/sign-upload", { method: "POST" });

    const { uploadUrl, apiKey, timestamp, folder, signature } = signJson.data;
    const formData = new FormData();
    formData.append("file", compressed);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("folder", folder);
    formData.append("signature", signature);

    const uploadRes = await fetch(uploadUrl, { method: "POST", body: formData });
    const uploadJson = (await uploadRes.json()) as {
      secure_url?: string;
      public_id?: string;
      error?: { message?: string };
    };
    if (!uploadRes.ok || !uploadJson.secure_url) {
      throw new Error(uploadJson.error?.message || "Cloudinary CV upload failed.");
    }
    notifySuccess("CV image uploaded!");
    return {
      url: uploadJson.secure_url,
      publicId: uploadJson.public_id ?? null,
    };
  };

  const toggleDraft = async (item: TutorMember) => {
    if (item.isDraft && (!item.name?.trim() || !item.role?.trim())) {
      openEditDrawer(item);
      notifyError("Name and Role are required before publishing a tutor.");
      return;
    }

    setBusyId(item.id);
    try {
      const nextDraft = !item.isDraft;
      await adminFetch<{ ok: boolean }>("/api/admin/tutors", {
        method: "PATCH",
        body: JSON.stringify({ id: item.id, isDraft: nextDraft }),
      });
      await load();
      void refreshSummary(true);
      notifySuccess(
        nextDraft
          ? `${getTutorName(item)} moved to Drafts.`
          : `${getTutorName(item)} published live!`
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to update draft status.");
    } finally {
      setBusyId(null);
    }
  };

  const toggleArchive = async (item: TutorMember) => {
    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutors", {
        method: "PATCH",
        body: JSON.stringify({ id: item.id, isArchived: !item.isArchived }),
      });
      await load();
      void refreshSummary(true);
      notifySuccess(
        item.isArchived
          ? `${getTutorName(item)} restored.`
          : `${getTutorName(item)} archived.`
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to update archive status.");
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (item: TutorMember) => {
    if (!window.confirm(`Delete ${getTutorName(item)} permanently?`)) {
      return;
    }
    setBusyId(item.id);
    try {
      await adminFetch<{ ok: boolean }>("/api/admin/tutors", {
        method: "DELETE",
        body: JSON.stringify({ id: item.id }),
      });
      await load();
      void refreshSummary(true);
      if (selectedId === item.id) {
        setDrawerOpen(false);
        clearDraft(EMPTY_DRAFT);
      }
      notifySuccess("Tutor profile deleted.");
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to delete tutor profile.");
    } finally {
      setBusyId(null);
    }
  };

  const isCreateMode = !selectedId && !reviewingSubmissionId;
  const trimmedAccountEmail = form.accountEmail.trim().toLowerCase();
  const isValidAccountEmail =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedAccountEmail);
  const hasFullProfileBasics = Boolean(form.name.trim() && form.role.trim());
  const isEmailOnlyInviteMode =
    isCreateMode && isValidAccountEmail && !hasFullProfileBasics;

  const commitSave = async (asDraft = false) => {
    if (isCreateMode && !hasFullProfileBasics) {
      if (!isValidAccountEmail) {
        notifyError("Enter the tutor's Google email address to add them.");
        return;
      }
    } else if (asDraft) {
      if (!form.name.trim() && !isValidAccountEmail) {
        notifyError("Enter a Google email or name to save a draft.");
        return;
      }
    } else if (!form.name.trim() || !form.role.trim()) {
      notifyError("Name and Role are required to publish directly.");
      return;
    }

    const parsedExpertise = form.expertiseText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedLanguages = form.languagesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedHighlights = form.teachingHighlightsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);
    const parsedEducation = form.education.filter((e) => e.title.trim());
    const parsedCustomHighlights = form.customHighlights.filter(
      (h) => h.label.trim() && h.value.trim()
    );
    const parsedSocialLinks =
      form.linkedinUrl.trim() || form.portfolioUrl.trim()
        ? {
            linkedin: form.linkedinUrl.trim() || null,
            portfolio: form.portfolioUrl.trim() || null,
          }
        : null;
    const parsedExp = form.experienceText.trim() ? Number(form.experienceText.trim()) : null;

    setSaving(true);
    try {
      if (reviewingSubmissionId) {
        await adminFetch<{ ok: boolean }>("/api/admin/tutor-submissions", {
          method: "POST",
          body: JSON.stringify({
            id: reviewingSubmissionId,
            action: "approve",
            group: form.group,
            link: form.link.trim() || "https://wa.me/923310207775",
            accountEmail: form.accountEmail.trim().toLowerCase() || null,
            autoApproveEdits: form.autoApproveEdits,
            overrides: {
              name: form.name.trim(),
              role: form.role.trim(),
              degree: form.degree.trim() || "",
              gender: form.gender,
              image: form.image.trim() || null,
              phone: form.phone.trim() || null,
              email: form.email.trim() || null,
              bio: form.bio.trim() || null,
              expertise: parsedExpertise.length > 0 ? parsedExpertise : null,
              experienceYears:
                parsedExp !== null && Number.isFinite(parsedExp) ? parsedExp : null,
              languages: parsedLanguages.length > 0 ? parsedLanguages : null,
              teachingMode: form.teachingMode,
              availability: form.availability.trim() || null,
              showPhonePublicly: form.showPhonePublicly,
              showEmailPublicly: form.showEmailPublicly,
              cvImages: form.cvImages.length > 0 ? form.cvImages : null,
              introVideoUrl: form.introVideoUrl.trim() || null,
              curricula: form.curricula.length > 0 ? form.curricula : null,
              teachingHighlights: parsedHighlights.length > 0 ? parsedHighlights : null,
              education: parsedEducation.length > 0 ? parsedEducation : null,
              customHighlights:
                parsedCustomHighlights.length > 0 ? parsedCustomHighlights : null,
              socialLinks: parsedSocialLinks,
            },
          }),
        });
        await load();
      void refreshSummary(true);
        setReviewingSubmissionId(null);
        clearDraft(EMPTY_DRAFT);
        setDrawerOpen(false);
        notifySuccess("Submission approved & applied!");
      } else {
        const effectiveDraft = isEmailOnlyInviteMode ? true : asDraft;
        const payload: Partial<TutorMember> = {
          ...(selectedId ? { id: selectedId } : {}),
          name: form.name.trim() || null,
          role: form.role.trim() || null,
          degree: form.degree.trim() || null,
          gender: form.gender,
          image: form.image.trim() || null,
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          bio: form.bio.trim() || null,
          expertise: parsedExpertise.length > 0 ? parsedExpertise : null,
          experienceYears:
            parsedExp !== null && Number.isFinite(parsedExp) ? parsedExp : null,
          languages: parsedLanguages.length > 0 ? parsedLanguages : null,
          teachingMode: form.teachingMode,
          availability: form.availability.trim() || null,
          contactPreference: form.contactPreference,
          showPhonePublicly: form.showPhonePublicly,
          showEmailPublicly: form.showEmailPublicly,
          cvImages: form.cvImages.length > 0 ? form.cvImages : null,
          introVideoUrl: form.introVideoUrl.trim() || null,
          curricula: form.curricula.length > 0 ? form.curricula : null,
          teachingHighlights: parsedHighlights.length > 0 ? parsedHighlights : null,
          education: parsedEducation.length > 0 ? parsedEducation : null,
          customHighlights:
            parsedCustomHighlights.length > 0 ? parsedCustomHighlights : null,
          socialLinks: parsedSocialLinks,
          link: form.link.trim() || "https://wa.me/923310207775",
          group: form.group,
          isDraft: effectiveDraft,
          isArchived: effectiveDraft ? false : form.isArchived,
          accountEmail: trimmedAccountEmail || null,
          autoApproveEdits: form.autoApproveEdits,
        };

        await adminFetch<{ ok: boolean }>("/api/admin/tutors", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        await load();
        void refreshSummary(true);
        clearDraft({ ...EMPTY_DRAFT, autoApproveEdits: true });

        if (isEmailOnlyInviteMode) {
          setInvitedEmailSuccess(trimmedAccountEmail);
          setFilter("draft");
          notifySuccess("Tutor invited! Share the portal link so they can set up their profile.");
        } else {
          setDrawerOpen(false);
          notifySuccess(
            effectiveDraft
              ? "Tutor profile saved as draft."
              : selectedId
                ? "Tutor profile saved & published."
                : "Tutor profile published!"
          );
        }
      }
    } catch (err) {
      notifyError(err instanceof Error ? err.message : "Failed to save tutor profile.");
    } finally {
      setSaving(false);
    }
  };

  const buildPreviewMember = (): TutorMember => ({
    id: selectedId || "preview-tutor",
    name: form.name.trim() || "Tutor",
    role: form.role.trim() || "Subject Tutor",
    degree: form.degree.trim() || null,
    gender: form.gender,
    image: form.image.trim() || null,
    phone: form.phone.trim() || null,
    email: form.email.trim() || null,
    bio: form.bio.trim() || null,
    expertise: form.expertiseText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    experienceYears: form.experienceText.trim() ? Number(form.experienceText.trim()) : null,
    languages: form.languagesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    teachingMode: form.teachingMode,
    availability: form.availability.trim() || null,
    contactPreference: form.contactPreference,
    link: form.link.trim() || "https://wa.me/923310207775",
    group: form.group,
    isArchived: form.isArchived,
  });

  return (
    <AdminShell
      title="Tutors"
      subtitle="Lead & Subject Tutors"
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPortalOpen((prev) => !prev)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition ${
              portalOpen
                ? "border-primary bg-primary/10 text-primary dark:border-accent dark:bg-accent/15 dark:text-accent"
                : "border-slate-200 bg-white text-primary hover:border-primary/40 dark:border-white/15 dark:bg-white/5 dark:text-slate-100"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Portal Link</span>
          </button>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light sm:px-3.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="sm:hidden">Add</span>
            <span className="hidden sm:inline">Add Tutor</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Google-Verified Tutor Portal Share Panel */}
        {portalOpen ? (
          <div className="rounded-2xl border border-primary/20 bg-white p-4 shadow-sm dark:border-amber-300/25 dark:bg-[#161410]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-extrabold text-primary dark:text-[#f7f4ee]">
                    Google-Verified Tutor Portal Link
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <ShieldCheck className="h-3 w-3" />
                    <span>Email-Locked</span>
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-stone-400">
                  Safe to share in your tutors&apos; WhatsApp group. Tutors sign in with Google and can only edit the profile whose Registered Google Email matches theirs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPortalOpen(false)}
                aria-label="Close portal panel"
                className="rounded-full p-1 text-slate-400 hover:text-primary dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={portalUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="form-field flex-1 py-2 font-mono text-xs"
              />
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <button
                  type="button"
                  onClick={() => void handleCopyPortal()}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary"
                >
                  {copiedPortal ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedPortal ? "Copied" : "Copy Link"}</span>
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Assalam o Alaikum Scholarlink Tutors! Sign in with your registered Google account on the Tutor Portal anytime to update your photo, subjects, qualification, or bio:\n${portalUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        ) : null}

        {/* Filter Chips + Search */}
        <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-300/85 bg-white p-3.5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-4">
          <div
            data-no-swipe="true"
            className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            {(
              [
                {
                  id: "applications",
                  label: "Applications",
                  count: counts.newApplications > 0 ? counts.newApplications : counts.applications,
                  alert: counts.newApplications > 0,
                },
                {
                  id: "pending",
                  label: "Pending Updates",
                  count: counts.pending,
                  alert: counts.pending > 0,
                },
                { id: "active", label: "Active", count: counts.active, alert: false },
                { id: "draft", label: "Drafts", count: counts.draft, alert: false },
                { id: "leads", label: "Lead Tutors", count: counts.leads, alert: false },
                { id: "subjects", label: "Subject Tutors", count: counts.subjects, alert: false },
                { id: "archived", label: "Archived", count: counts.archived, alert: false },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                      : tab.alert
                      ? "border-amber-300 bg-amber-50 text-amber-900 hover:border-amber-400 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-primary/40 dark:border-amber-100/15 dark:bg-[#1e1b16] dark:text-stone-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                      tab.alert && !active
                        ? "bg-amber-500 text-primary"
                        : "bg-black/10 dark:bg-white/10"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {filter !== "pending" && filter !== "applications" ? (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, role, subjects..."
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-accent focus:outline-none dark:border-amber-100/15 dark:bg-[#110f0c] dark:text-[#f7f4ee]"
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
          ) : null}
        </div>

        {/* Applications Pipeline OR Pending Updates Queue OR Tutors Grid */}
        {filter === "applications" ? (
          <TutorApplicationsPanel
            applications={applications}
            onChanged={async () => {
              await load();
      void refreshSummary(true);
            }}
          />
        ) : filter === "pending" ? (
          <TutorSubmissionsPanel
            pendingSubmissions={pendingSubmissions}
            historySubmissions={historySubmissions}
            tutorsById={tutorsById}
            busyId={busyId}
            onOpenPortal={() => setPortalOpen(true)}
            onApproveDirect={(sub) => void approveSubmissionDirect(sub)}
            onEditAndApprove={openSubmissionInDrawer}
            onReject={(sub) => void rejectSubmission(sub)}
            onDeleteHistory={(sub) => void deleteSubmissionRecord(sub)}
          />
        ) : loading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={`tutor-skel-${i}`}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-amber-100/10 dark:bg-[#161410]"
              />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center dark:border-amber-100/15 dark:bg-[#161410]">
            <p className="text-sm font-bold text-primary dark:text-[#f7f4ee]">
              No tutors match this filter.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {canReorder ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-primary/15 bg-white/90 px-3.5 py-2.5 text-xs text-slate-600 dark:border-amber-100/15 dark:bg-[#161410] dark:text-stone-300">
                <span>
                  Top <strong className="text-primary dark:text-accent">3</strong> ranked tutors are featured on the Homepage. Use{" "}
                  <strong className="text-primary dark:text-[#f7f4ee]">↑ ↓</strong> to reorder.
                </span>
              </div>
            ) : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {visibleItems.map((item, idx) => {
              const isBusy = busyId === item.id;
              const isAwaitingSetup = Boolean(
                item.isDraft &&
                  !item.isArchived &&
                  item.accountEmail &&
                  (!item.name?.trim() || !item.role?.trim())
              );
              const displayName = item.name?.trim()
                ? getTutorName(item)
                : item.accountEmail || "Invited Tutor";
              const isHomepageFeatured = canReorder && idx < 3;
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-300/85 bg-white p-4 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-none"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-slate-100 dark:ring-white/15">
                      <Image
                        src={getTutorImage(item)}
                        alt={displayName}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canReorder ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              isHomepageFeatured
                                ? "bg-accent text-primary"
                                : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                            }`}
                          >
                            #{idx + 1}
                            {isHomepageFeatured ? " · Home" : ""}
                          </span>
                        ) : null}
                        <h3 className="truncate text-sm font-extrabold text-primary dark:text-white">
                          {displayName}
                        </h3>
                        {isAwaitingSetup ? (
                          <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300">
                            Awaiting Setup
                          </span>
                        ) : (
                          <>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                isLeadTutor(item)
                                  ? "bg-accent/20 text-accent-dark dark:text-accent"
                                  : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                              }`}
                            >
                              {isLeadTutor(item) ? "Lead" : "Tutor"}
                            </span>
                            {item.isDraft && !item.isArchived ? (
                              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                                Draft
                              </span>
                            ) : null}
                          </>
                        )}
                        {item.isArchived ? (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-white/10 dark:text-slate-400">
                            Archived
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-xs font-semibold text-accent-dark dark:text-accent">
                        {isAwaitingSetup
                          ? "Tutor can sign in with Google to fill in their profile"
                          : getTutorRole(item)}
                      </p>
                      {!isAwaitingSetup ? (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                          {getTutorDegree(item)}
                        </p>
                      ) : null}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {item.accountEmail ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <ShieldCheck className="h-3 w-3" />
                            <span className="max-w-[165px] truncate">{item.accountEmail}</span>
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/5 dark:text-slate-400">
                            No portal Gmail linked
                          </span>
                        )}
                        {item.autoApproveEdits ? (
                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">
                            Auto-Publish
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-3 dark:border-amber-100/10 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => openEditDrawer(item)}
                      className="inline-flex min-h-[38px] items-center rounded-full bg-primary px-4 text-xs font-bold text-white dark:bg-accent dark:text-primary"
                    >
                      Edit
                    </button>
                    {canReorder ? (
                      <div className="inline-flex items-center overflow-hidden rounded-full border border-slate-200 dark:border-amber-100/15">
                        <button
                          type="button"
                          disabled={isBusy || idx === 0}
                          onClick={() => void moveTutorOrder(idx, -1)}
                          aria-label={`Move ${displayName} up`}
                          title="Rank higher"
                          className="flex h-[36px] w-8 items-center justify-center text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:text-stone-300 dark:hover:bg-white/10"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || idx === visibleItems.length - 1}
                          onClick={() => void moveTutorOrder(idx, 1)}
                          aria-label={`Move ${displayName} down`}
                          title="Rank lower"
                          className="flex h-[36px] w-8 items-center justify-center border-l border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 dark:border-amber-100/15 dark:text-stone-300 dark:hover:bg-white/10"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setPreviewModalTutor(item)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-slate-200 px-3 text-xs font-bold text-slate-700 dark:border-amber-100/15 dark:text-stone-200"
                    >
                      <Eye className="h-3 w-3" />
                      <span>View</span>
                    </button>
                    {!item.isArchived ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void toggleDraft(item)}
                        className={`inline-flex min-h-[38px] items-center rounded-full border px-3 text-xs font-bold disabled:opacity-50 ${
                          item.isDraft
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "border-amber-300/80 bg-amber-50/70 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                        }`}
                      >
                        {item.isDraft ? "Publish" : "Draft"}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void toggleArchive(item)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-slate-200 px-3 text-xs font-bold text-slate-600 disabled:opacity-50 dark:border-amber-100/15 dark:text-stone-300"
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
                      onClick={() => void removeItem(item)}
                      aria-label={`Delete ${displayName}`}
                      className="ml-auto inline-flex min-h-[38px] items-center gap-1 rounded-full border border-red-200 px-3 text-xs font-bold text-red-700 disabled:opacity-50 dark:border-red-500/35 dark:text-red-300"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span className="hidden min-[400px]:inline">Delete</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          </div>
        )}
      </div>

      {/* Mobile-Optimized Add / Edit Tutor Drawer (Email-First Onboarding) */}
      <AdminEditorDrawer
        open={drawerOpen}
        title={
          invitedEmailSuccess
            ? "Tutor Invited"
            : reviewingSubmissionId
            ? "Review Submission"
            : selectedId
            ? "Edit Tutor"
            : "Add Tutor"
        }
        subtitle={
          invitedEmailSuccess
            ? "Ready for Self-Setup"
            : reviewingSubmissionId
            ? "Tweak details before publishing"
            : isCreateMode
            ? "Quick Email Invite"
            : form.accountEmail || "Tutor Profile"
        }
        headerExtra={
          !invitedEmailSuccess && (selectedId || reviewingSubmissionId || hasFullProfileBasics) ? (
            <button
              type="button"
              onClick={() => setPreviewModalTutor(buildPreviewMember())}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 text-xs font-bold text-primary transition hover:border-primary/40 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Preview</span>
            </button>
          ) : null
        }
        restoredFromDraft={
          !invitedEmailSuccess &&
          !selectedId &&
          !reviewingSubmissionId &&
          restoredFromDraft
        }
        onDiscardDraft={() => clearDraft({ ...EMPTY_DRAFT, autoApproveEdits: true })}
        onClose={() => {
          setDrawerOpen(false);
          setReviewingSubmissionId(null);
          setInvitedEmailSuccess(null);
        }}
        footer={
          invitedEmailSuccess ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setInvitedEmailSuccess(null);
                  setCopiedInviteLink(false);
                  clearDraft({ ...EMPTY_DRAFT, autoApproveEdits: true });
                }}
                className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-xs font-bold text-primary transition hover:border-primary/40 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              >
                Invite Another
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setInvitedEmailSuccess(null);
                }}
                className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-primary px-4 text-xs font-extrabold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary"
              >
                Done
              </button>
            </div>
          ) : isCreateMode && !hasFullProfileBasics ? (
            <button
              type="button"
              disabled={saving || !isValidAccountEmail}
              onClick={() => void commitSave(true)}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-primary-light disabled:opacity-45 dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
            >
              <Mail className="h-4 w-4" />
              <span>{saving ? "Adding Tutor..." : "Add Tutor by Email"}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              {!reviewingSubmissionId ? (
                <button
                  type="button"
                  disabled={
                    saving ||
                    uploadingPhoto ||
                    (!form.name.trim() && !isValidAccountEmail)
                  }
                  onClick={() => void commitSave(true)}
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-full border border-amber-400/80 bg-amber-50 px-4 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
                >
                  Draft
                </button>
              ) : null}
              <button
                type="button"
                disabled={
                  saving ||
                  uploadingPhoto ||
                  !form.name.trim() ||
                  !form.role.trim()
                }
                onClick={() => void commitSave(false)}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-full bg-accent px-5 text-xs font-extrabold text-primary transition hover:bg-accent-light disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : reviewingSubmissionId
                  ? "Approve & Publish"
                  : selectedId && !form.isDraft
                  ? "Save Changes"
                  : "Publish Tutor"}
              </button>
            </div>
          )
        }
      >
        {invitedEmailSuccess ? (
          <div className="space-y-4 py-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/85 p-4 text-center dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-display text-base font-extrabold text-primary dark:text-white">
                Tutor Access Granted
              </h3>
              <p className="mt-1 break-all font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300">
                {invitedEmailSuccess}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Share the Tutor Portal link below. Once they sign in with this Google account,
                they can fill in their photo, bio, subjects, CV &amp; details themselves.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#141419]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tutor Portal Link
              </p>
              <p className="mt-1 truncate font-mono text-xs text-primary dark:text-slate-200">
                {portalUrl}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(portalUrl);
                      setCopiedInviteLink(true);
                      notifySuccess("Tutor Portal link copied!");
                    } catch {
                      notifyError("Copy failed — select link manually.");
                    }
                  }}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary"
                >
                  {copiedInviteLink ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedInviteLink ? "Copied" : "Copy Link"}</span>
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Assalam o Alaikum! You have been added as a tutor on Scholarlink Online Tutors. Please sign in with your Google email (${invitedEmailSuccess}) at the Tutor Portal to complete and manage your profile:\n${portalUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Step 1: Google Email Access (Top & Primary in Add Mode) */}
            <div className="space-y-3 rounded-2xl border border-primary/20 bg-[#f5f8fc] p-3.5 dark:border-accent/25 dark:bg-[#131318] sm:p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-accent-dark dark:text-accent" />
                <p className="text-xs font-extrabold text-primary dark:text-white">
                  {isCreateMode
                    ? "Step 1 · Tutor's Google Email"
                    : "Tutor Portal Access (Private)"}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Google Email Address {isCreateMode ? "*" : ""}
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  className="form-field w-full bg-white dark:bg-[#09090b]"
                  placeholder="teacher.name@gmail.com"
                  value={form.accountEmail}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, accountEmail: e.target.value }))
                  }
                />
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {isCreateMode
                    ? "That's all you need! The tutor signs in at /portal/tutor with this Gmail to fill in and manage their own profile."
                    : "Locked exclusively to this Google account on /portal/tutor (never shown publicly)."}
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200/90 bg-white p-3 dark:border-white/10 dark:bg-[#0d0d10]">
                <input
                  type="checkbox"
                  checked={form.autoApproveEdits}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, autoApproveEdits: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary accent-primary"
                />
                <span className="text-xs leading-snug">
                  <span className="block font-bold text-primary dark:text-white">
                    Let tutor publish &amp; manage their own profile
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">
                    When enabled, their completed profile and future edits go live automatically. Turn off to review changes first.
                  </span>
                </span>
              </label>
            </div>

            {/* Profile Basics & Photo (Collapsed by default when adding a new tutor by email) */}
            <AdminDrawerSection
              title={
                isCreateMode
                  ? "Pre-fill Profile Details (Optional)"
                  : "Profile Basics & Photo"
              }
              description={
                isCreateMode
                  ? "Skip this to let the tutor enter their own name, photo & details"
                  : "Name, role, degree & avatar"
              }
              badge={form.name.trim() ? form.name.trim() : null}
              defaultOpen={!isCreateMode}
            >
              {/* Profile Photo Upload Card */}
              <div className="flex items-center gap-3 rounded-xl border border-slate-200/90 bg-slate-50 p-3 dark:border-white/10 dark:bg-[#09090b]">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-accent/40">
                  <Image
                    src={getTutorImage(buildPreviewMember())}
                    alt="Preview avatar"
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePhotoUpload}
                        disabled={uploadingPhoto}
                        className="hidden"
                      />
                      {uploadingPhoto ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>{uploadingPhoto ? "Uploading..." : "Upload Photo"}</span>
                    </label>

                    {form.image ? (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, image: "" }))}
                        className="text-xs font-bold text-slate-500 hover:text-red-600 dark:text-slate-400"
                      >
                        Reset
                      </button>
                    ) : null}
                  </div>
                  <input
                    className="form-field w-full py-1.5 text-xs"
                    placeholder="Or paste photo URL"
                    value={form.image}
                    onChange={(e) => setForm((prev) => ({ ...prev, image: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Full Name
                  </label>
                  <input
                    className="form-field w-full"
                    placeholder="e.g., Sir Hamza Ahmed"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Role / Title
                  </label>
                  <input
                    className="form-field w-full"
                    placeholder="e.g., Mathematics & Physics Tutor"
                    value={form.role}
                    onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Qualification / Degree
                </label>
                <input
                  className="form-field w-full"
                  placeholder="e.g., M.Sc. Mathematics, MS Biotechnology"
                  value={form.degree}
                  onChange={(e) => setForm((prev) => ({ ...prev, degree: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Tier
                  </label>
                  <select
                    className="form-field w-full"
                    value={form.group}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, group: e.target.value as TutorGroup }))
                    }
                  >
                    <option value="general-faculty">Tutor</option>
                    <option value="academy-head">Lead Tutor</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Avatar Gender
                  </label>
                  <select
                    className="form-field w-full"
                    value={form.gender}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, gender: e.target.value as TutorGender }))
                    }
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </div>
              </div>
            </AdminDrawerSection>

            {/* Teaching, Bio & Contact (Collapsed by default for clean mobile view) */}
            <AdminDrawerSection
              title="Bio, Subjects & Contact"
              description="Expertise, languages, experience, email & WhatsApp"
              badge={
                form.expertiseText.trim()
                  ? `${form.expertiseText.split(",").filter((s) => s.trim()).length} subjects`
                  : null
              }
              defaultOpen={false}
            >
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Short Bio
                </label>
                <textarea
                  className="form-field min-h-[90px] w-full"
                  placeholder="Teaching philosophy, experience, and student outcomes..."
                  value={form.bio}
                  onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Subjects (comma separated)
                  </label>
                  <input
                    className="form-field w-full"
                    placeholder="Algebra, IGCSE Maths, SAT"
                    value={form.expertiseText}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, expertiseText: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Languages (comma separated)
                  </label>
                  <input
                    className="form-field w-full"
                    placeholder="English, Urdu, Arabic"
                    value={form.languagesText}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, languagesText: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Experience (yrs)
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="form-field w-full"
                    placeholder="e.g., 6"
                    value={form.experienceText}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, experienceText: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Mode
                  </label>
                  <select
                    className="form-field w-full"
                    value={form.teachingMode}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        teachingMode: e.target.value as TutorTeachingMode,
                      }))
                    }
                  >
                    <option value="Online">Online</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="In-person">In-person</option>
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Availability
                  </label>
                  <input
                    className="form-field w-full"
                    placeholder="Mon-Sat, Flexible"
                    value={form.availability}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, availability: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Display Email (Optional)
                  </label>
                  <input
                    type="email"
                    className="form-field w-full"
                    placeholder="tutor@scholarlinktutors.com"
                    value={form.email}
                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Phone / WhatsApp (Optional)
                  </label>
                  <input
                    className="form-field w-full"
                    placeholder="+92 300 1234567"
                    value={form.phone}
                    onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
              </div>
            </AdminDrawerSection>

            {/* Portfolio, CV & Intro Video (Only shown cleanly when editing or expanded) */}
            {!isCreateMode || hasFullProfileBasics ? (
              <TutorPortfolioFields
                values={{
                  cvImages: form.cvImages,
                  introVideoUrl: form.introVideoUrl,
                  curricula: form.curricula,
                  teachingHighlightsText: form.teachingHighlightsText,
                  education: form.education,
                  customHighlights: form.customHighlights,
                  showPhonePublicly: form.showPhonePublicly,
                  showEmailPublicly: form.showEmailPublicly,
                  linkedinUrl: form.linkedinUrl,
                  portfolioUrl: form.portfolioUrl,
                }}
                onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
                onUploadCvImage={handleAdminCvUpload}
                hasPhone={Boolean(form.phone.trim())}
                hasEmail={Boolean(form.email.trim())}
              />
            ) : null}
          </div>
        )}
      </AdminEditorDrawer>

      <TutorModal
        tutor={previewModalTutor}
        onClose={() => setPreviewModalTutor(null)}
      />
    </AdminShell>
  );
}

export default function AdminTutorsPage() {
  return (
    <Suspense fallback={null}>
      <AdminTutorsContent />
    </Suspense>
  );
}
