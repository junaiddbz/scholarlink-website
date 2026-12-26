import { adminDb } from "@/lib/firebase-admin";
import {
  DEFAULT_TUTOR_HIRING_CONFIG,
  sortTutorsByRank,
  TUTOR_MEMBERS,
  type TutorApplication,
  type TutorApplicationStatus,
  type TutorHiringConfig,
  type TutorMember,
  type TutorSubmission,
  type TutorSubmissionStatus,
} from "@/lib/tutors";
import {
  fallbackOnEmptyCollection,
  invalidateCollectionCache,
  loadWithCache,
  nowIso,
  withAuditFields,
} from "@/lib/store/cache";

// Keep underlying Firestore collection names intact to preserve all live records.
const tutorsCollection = "faculty";
const tutorSubmissionsCollection = "faculty_submissions";
const tutorApplicationsCollection = "tutor_applications";
const appSettingsCollection = "app_settings";
const tutorHiringDocId = "tutor_hiring";

export async function readTutors(includeArchived = false): Promise<TutorMember[]> {
  const cacheKey = `${tutorsCollection}:${includeArchived ? "all" : "active"}`;

  return loadWithCache(cacheKey, async () => {
    if (includeArchived) {
      const snapshot = await adminDb.collection(tutorsCollection).get();
      if (snapshot.empty) {
        return sortTutorsByRank(fallbackOnEmptyCollection(TUTOR_MEMBERS));
      }

      return sortTutorsByRank(snapshot.docs.map((doc) => doc.data() as TutorMember));
    }

    const activeSnapshot = await adminDb
      .collection(tutorsCollection)
      .where("isArchived", "==", false)
      .get();

    if (!activeSnapshot.empty) {
      return sortTutorsByRank(
        activeSnapshot.docs
          .map((doc) => doc.data() as TutorMember)
          .filter((item) => item.isDraft !== true)
      );
    }

    const fullSnapshot = await adminDb.collection(tutorsCollection).get();
    if (fullSnapshot.empty) {
      return sortTutorsByRank(fallbackOnEmptyCollection(TUTOR_MEMBERS));
    }

    const items = fullSnapshot.docs.map((doc) => doc.data() as TutorMember);
    return sortTutorsByRank(
      items.filter((item) => item.isArchived !== true && item.isDraft !== true)
    );
  });
}

export async function upsertTutor(data: TutorMember, actorEmail?: string) {
  await adminDb
    .collection(tutorsCollection)
    .doc(data.id)
    .set(
      withAuditFields(
        {
          ...data,
          isDraft: data.isDraft ?? false,
          isArchived: data.isArchived ?? false,
        },
        actorEmail
      ),
      {
        merge: true,
      }
    );

  invalidateCollectionCache(tutorsCollection);
}

export async function createTutor(
  data: Omit<TutorMember, "id">,
  actorEmail?: string
): Promise<TutorMember> {
  const ref = adminDb.collection(tutorsCollection).doc();
  const record: TutorMember = {
    ...data,
    id: ref.id,
  };

  await ref.set(
    withAuditFields(
      {
        ...record,
        isDraft: record.isDraft ?? false,
        isArchived: record.isArchived ?? false,
      },
      actorEmail
    ),
    { merge: true }
  );

  invalidateCollectionCache(tutorsCollection);
  return record;
}

export async function setTutorArchived(
  id: string,
  isArchived: boolean,
  actorEmail?: string
) {
  await adminDb.collection(tutorsCollection).doc(id).set(
    {
      isArchived,
      updatedAt: nowIso(),
      updatedBy: actorEmail ?? null,
    },
    { merge: true }
  );

  invalidateCollectionCache(tutorsCollection);
}

export async function setTutorDraft(
  id: string,
  isDraft: boolean,
  actorEmail?: string
) {
  await adminDb.collection(tutorsCollection).doc(id).set(
    {
      isDraft,
      ...(isDraft ? {} : { isArchived: false }),
      updatedAt: nowIso(),
      updatedBy: actorEmail ?? null,
    },
    { merge: true }
  );

  invalidateCollectionCache(tutorsCollection);
}

export async function reorderTutors(orderedIds: string[], actorEmail?: string) {
  const uniqueIds = Array.from(
    new Set(orderedIds.map((id) => id.trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) {
    return;
  }

  const timestamp = nowIso();
  const batch = adminDb.batch();

  uniqueIds.forEach((id, index) => {
    batch.set(
      adminDb.collection(tutorsCollection).doc(id),
      {
        sortOrder: index,
        updatedAt: timestamp,
        updatedBy: actorEmail ?? null,
      },
      { merge: true }
    );
  });

  await batch.commit();
  invalidateCollectionCache(tutorsCollection);
}

export async function deleteTutor(id: string) {
  await adminDb.collection(tutorsCollection).doc(id).delete();
  invalidateCollectionCache(tutorsCollection);
}

export async function getTutorById(id: string): Promise<TutorMember | null> {
  const clean = id.trim();
  if (!clean) {
    return null;
  }
  const doc = await adminDb.collection(tutorsCollection).doc(clean).get();
  if (doc.exists) {
    return doc.data() as TutorMember;
  }
  const all = await readTutors(true);
  return all.find((item) => item.id === clean) ?? null;
}

export async function findTutorByAccountEmail(email: string): Promise<TutorMember | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  // Include non-archived drafts so tutors invited by email can sign in and complete their own profile
  const allTutors = await readTutors(true);
  return (
    allTutors.find(
      (item) =>
        item.isArchived !== true &&
        (item.accountEmail ?? "").trim().toLowerCase() === normalized
    ) ?? null
  );
}

// ── Profile Update Submissions ───────────────────────────────────────────────

export async function listTutorSubmissions(
  status?: TutorSubmissionStatus
): Promise<TutorSubmission[]> {
  const snapshot = await adminDb.collection(tutorSubmissionsCollection).get();
  if (snapshot.empty) {
    return [];
  }

  return snapshot.docs
    .map((doc) => {
      const raw = doc.data() as TutorSubmission;
      return {
        ...raw,
        targetTutorId: raw.targetTutorId ?? raw.targetFacultyId ?? null,
        targetTutorName: raw.targetTutorName ?? raw.targetFacultyName ?? null,
      };
    })
    .filter((item) => (status ? item.status === status : true))
    .sort((a, b) => (Date.parse(b.submittedAt) || 0) - (Date.parse(a.submittedAt) || 0));
}

export async function findPendingSubmissionForTutor(
  tutorId: string
): Promise<TutorSubmission | null> {
  const clean = tutorId.trim();
  if (!clean) {
    return null;
  }
  const pending = await listTutorSubmissions("pending");
  return (
    pending.find(
      (item) => (item.targetTutorId ?? item.targetFacultyId ?? "") === clean
    ) ?? null
  );
}

export async function getTutorSubmissionById(
  id: string
): Promise<TutorSubmission | null> {
  const clean = id.trim();
  if (!clean) {
    return null;
  }
  const doc = await adminDb.collection(tutorSubmissionsCollection).doc(clean).get();
  if (!doc.exists) {
    return null;
  }
  const raw = doc.data() as TutorSubmission;
  return {
    ...raw,
    targetTutorId: raw.targetTutorId ?? raw.targetFacultyId ?? null,
    targetTutorName: raw.targetTutorName ?? raw.targetFacultyName ?? null,
  };
}

export async function createTutorSubmission(
  data: Omit<
    TutorSubmission,
    "id" | "status" | "submittedAt" | "reviewedAt" | "reviewedBy"
  >
): Promise<TutorSubmission> {
  const ref = adminDb.collection(tutorSubmissionsCollection).doc();
  const record: TutorSubmission = {
    ...data,
    id: ref.id,
    status: "pending",
    submittedAt: nowIso(),
    reviewedAt: null,
    reviewedBy: null,
  };
  await ref.set(record);
  return record;
}

export async function updateTutorSubmissionStatus(
  id: string,
  status: TutorSubmissionStatus,
  actorEmail?: string
) {
  await adminDb.collection(tutorSubmissionsCollection).doc(id).set(
    {
      status,
      reviewedAt: nowIso(),
      reviewedBy: actorEmail ?? null,
    },
    { merge: true }
  );
}

export async function deleteTutorSubmission(id: string) {
  await adminDb.collection(tutorSubmissionsCollection).doc(id).delete();
}

// ── Recruitment Applications & Hiring Status ─────────────────────────────────

export async function getTutorHiringConfig(): Promise<TutorHiringConfig> {
  const doc = await adminDb.collection(appSettingsCollection).doc(tutorHiringDocId).get();
  if (!doc.exists) {
    return DEFAULT_TUTOR_HIRING_CONFIG;
  }
  const data = doc.data() as Partial<TutorHiringConfig>;
  const rawHeadline = data.headline?.trim();
  const normalizedHeadline =
    !rawHeadline ||
    rawHeadline.toLowerCase() === "priority subjects we are actively hiring for"
      ? DEFAULT_TUTOR_HIRING_CONFIG.headline
      : rawHeadline;
  return {
    isHiring: data.isHiring !== false,
    headline: normalizedHeadline,
    prioritySubjects:
      Array.isArray(data.prioritySubjects) && data.prioritySubjects.length > 0
        ? data.prioritySubjects
        : DEFAULT_TUTOR_HIRING_CONFIG.prioritySubjects,
    updatedAt: data.updatedAt,
    updatedBy: data.updatedBy ?? null,
  };
}

export async function upsertTutorHiringConfig(
  input: Pick<TutorHiringConfig, "isHiring" | "headline" | "prioritySubjects">,
  actorEmail?: string
): Promise<TutorHiringConfig> {
  const record: TutorHiringConfig = {
    isHiring: Boolean(input.isHiring),
    headline: input.headline.trim() || DEFAULT_TUTOR_HIRING_CONFIG.headline,
    prioritySubjects: input.prioritySubjects.map((s) => s.trim()).filter(Boolean).slice(0, 12),
    updatedAt: nowIso(),
    updatedBy: actorEmail ?? null,
  };
  await adminDb.collection(appSettingsCollection).doc(tutorHiringDocId).set(record);
  invalidateCollectionCache(appSettingsCollection);
  return record;
}

export async function listTutorApplications(
  status?: TutorApplicationStatus
): Promise<TutorApplication[]> {
  const snapshot = await adminDb.collection(tutorApplicationsCollection).get();
  if (snapshot.empty) {
    return [];
  }
  return snapshot.docs
    .map((doc) => doc.data() as TutorApplication)
    .filter((item) => (status ? item.status === status : true))
    .sort((a, b) => (Date.parse(b.submittedAt) || 0) - (Date.parse(a.submittedAt) || 0));
}

export async function getTutorApplicationById(
  id: string
): Promise<TutorApplication | null> {
  const clean = id.trim();
  if (!clean) {
    return null;
  }
  const doc = await adminDb.collection(tutorApplicationsCollection).doc(clean).get();
  if (!doc.exists) {
    return null;
  }
  return doc.data() as TutorApplication;
}

export async function findLatestApplicationByEmail(
  email: string
): Promise<TutorApplication | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return null;
  }
  const snapshot = await adminDb
    .collection(tutorApplicationsCollection)
    .where("googleEmail", "==", normalized)
    .get();
  if (snapshot.empty) {
    return null;
  }
  const sorted = snapshot.docs
    .map((doc) => doc.data() as TutorApplication)
    .sort((a, b) => (Date.parse(b.submittedAt) || 0) - (Date.parse(a.submittedAt) || 0));
  return sorted[0] ?? null;
}

export async function createTutorApplication(
  data: Omit<
    TutorApplication,
    | "id"
    | "status"
    | "submittedAt"
    | "reviewedAt"
    | "reviewedBy"
    | "adminNotes"
    | "onboardedTutorId"
  >
): Promise<TutorApplication> {
  const ref = adminDb.collection(tutorApplicationsCollection).doc();
  const record: TutorApplication = {
    ...data,
    id: ref.id,
    status: "new",
    adminNotes: null,
    onboardedTutorId: null,
    submittedAt: nowIso(),
    reviewedAt: null,
    reviewedBy: null,
  };
  await ref.set(record);
  return record;
}

export async function updateTutorApplication(
  id: string,
  patch: Partial<Pick<TutorApplication, "status" | "adminNotes" | "onboardedTutorId">>,
  actorEmail?: string
) {
  await adminDb.collection(tutorApplicationsCollection).doc(id).set(
    {
      ...patch,
      reviewedAt: nowIso(),
      reviewedBy: actorEmail ?? null,
    },
    { merge: true }
  );
}

export async function deleteTutorApplication(id: string) {
  await adminDb.collection(tutorApplicationsCollection).doc(id).delete();
}
