import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import {
  PROGRAM_CATEGORIES,
  PROGRAMS,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import {
  fallbackOnEmptyCollection,
  invalidateCollectionCache,
  loadWithCache,
  nowIso,
  withAuditFields,
} from "@/lib/store/cache";

// Keep underlying Firestore collection names intact to preserve all live records.
const categoriesCollection = "categories";
const programsCollection = "courses";

const OPTIONAL_PROGRAM_KEYS: Array<keyof Program> = [
  "programType",
  "curricula",
  "duration",
  "prerequisites",
  "classFormat",
  "targetAudience",
  "customFields",
  "cardPreviewSpecs",
  "highlights",
  "tutorIds",
  "isFeatured",
  "sortOrder",
  "planPdfUrl",
  "planPdfPublicId",
  "planPdfName",
  "planPdfSizeBytes",
  "planPdfLabel",
];

const OPTIONAL_CATEGORY_KEYS: Array<keyof ProgramCategoryMeta> = [
  "programType",
  "icon",
  "colorTheme",
  "sortOrder",
];

function prepareRecordForWrite<T extends Record<string, unknown>>(
  data: T,
  optionalKeys: Array<keyof T>,
  isUpdate: boolean
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  if (isUpdate) {
    for (const key of optionalKeys) {
      if (data[key] === undefined) {
        result[key as string] = FieldValue.delete();
      }
    }
  }
  return result;
}

export async function readCategories(
  includeArchived = false
): Promise<ProgramCategoryMeta[]> {
  const cacheKey = `${categoriesCollection}:${includeArchived ? "all" : "active"}`;

  return loadWithCache(cacheKey, async () => {
    if (includeArchived) {
      const snapshot = await adminDb.collection(categoriesCollection).get();
      if (snapshot.empty) {
        return fallbackOnEmptyCollection(PROGRAM_CATEGORIES);
      }

      return snapshot.docs.map((doc) => doc.data() as ProgramCategoryMeta);
    }

    const activeSnapshot = await adminDb
      .collection(categoriesCollection)
      .where("isArchived", "==", false)
      .get();

    if (!activeSnapshot.empty) {
      return activeSnapshot.docs
        .map((doc) => doc.data() as ProgramCategoryMeta)
        .filter((item) => item.isDraft !== true);
    }

    const fullSnapshot = await adminDb.collection(categoriesCollection).get();
    if (fullSnapshot.empty) {
      return fallbackOnEmptyCollection(PROGRAM_CATEGORIES);
    }

    const items = fullSnapshot.docs.map((doc) => doc.data() as ProgramCategoryMeta);
    return items.filter((item) => item.isArchived !== true && item.isDraft !== true);
  });
}

export async function upsertCategory(
  data: ProgramCategoryMeta,
  actorEmail?: string
) {
  const payload = prepareRecordForWrite(
    withAuditFields(
      { ...data, isDraft: data.isDraft ?? false, isArchived: data.isArchived ?? false },
      actorEmail
    ),
    OPTIONAL_CATEGORY_KEYS,
    true
  );

  await adminDb
    .collection(categoriesCollection)
    .doc(data.id)
    .set(payload, { merge: true });

  invalidateCollectionCache(categoriesCollection);
}

export async function createCategory(
  data: Omit<ProgramCategoryMeta, "id">,
  actorEmail?: string
): Promise<ProgramCategoryMeta> {
  const ref = adminDb.collection(categoriesCollection).doc();
  const record: ProgramCategoryMeta = {
    ...data,
    id: ref.id,
  };

  const payload = prepareRecordForWrite(
    withAuditFields(
      { ...record, isDraft: record.isDraft ?? false, isArchived: record.isArchived ?? false },
      actorEmail
    ),
    OPTIONAL_CATEGORY_KEYS,
    false
  );

  await ref.set(payload, { merge: true });

  invalidateCollectionCache(categoriesCollection);
  return record;
}

export async function setCategoryArchived(
  id: string,
  isArchived: boolean,
  actorEmail?: string,
  options?: { archiveCourses?: boolean; reassignToCategoryId?: string }
) {
  const timestamp = nowIso();
  const batch = adminDb.batch();

  batch.set(
    adminDb.collection(categoriesCollection).doc(id),
    {
      isArchived,
      updatedAt: timestamp,
      updatedBy: actorEmail ?? null,
    },
    { merge: true }
  );

  if (options?.reassignToCategoryId && options.reassignToCategoryId !== id) {
    const affected = await adminDb
      .collection(programsCollection)
      .where("category", "==", id)
      .get();

    for (const doc of affected.docs) {
      batch.set(
        doc.ref,
        {
          category: options.reassignToCategoryId,
          updatedAt: timestamp,
          updatedBy: actorEmail ?? null,
        },
        { merge: true }
      );
    }
  } else if (isArchived && options?.archiveCourses) {
    const affected = await adminDb
      .collection(programsCollection)
      .where("category", "==", id)
      .get();

    for (const doc of affected.docs) {
      batch.set(
        doc.ref,
        {
          isArchived: true,
          updatedAt: timestamp,
          updatedBy: actorEmail ?? null,
        },
        { merge: true }
      );
    }
  }

  await batch.commit();
  invalidateCollectionCache(categoriesCollection);
  invalidateCollectionCache(programsCollection);
}

export async function setCategoryDraft(
  id: string,
  isDraft: boolean,
  actorEmail?: string
) {
  await adminDb.collection(categoriesCollection).doc(id).set(
    {
      isDraft,
      ...(isDraft ? {} : { isArchived: false }),
      updatedAt: nowIso(),
      updatedBy: actorEmail ?? null,
    },
    { merge: true }
  );

  invalidateCollectionCache(categoriesCollection);
}

export async function reorderCategories(orderedIds: string[], actorEmail?: string) {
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
      adminDb.collection(categoriesCollection).doc(id),
      {
        sortOrder: index,
        updatedAt: timestamp,
        updatedBy: actorEmail ?? null,
      },
      { merge: true }
    );
  });

  await batch.commit();
  invalidateCollectionCache(categoriesCollection);
}

export async function deleteCategory(id: string) {
  await adminDb.collection(categoriesCollection).doc(id).delete();
  invalidateCollectionCache(categoriesCollection);
}

export async function deleteCategorySafely(
  id: string,
  options?: { reassignToCategoryId?: string; archiveCourses?: boolean },
  actorEmail?: string
): Promise<
  | { ok: true; reassignedCount: number; archivedCount: number }
  | { ok: false; blocked: true; courseCount: number }
> {
  const affectedSnapshot = await adminDb
    .collection(programsCollection)
    .where("category", "==", id)
    .get();

  const courseCount = affectedSnapshot.size;

  if (courseCount > 0) {
    const targetCategoryId = options?.reassignToCategoryId?.trim();
    const shouldArchiveCourses = Boolean(options?.archiveCourses);

    if (!targetCategoryId && !shouldArchiveCourses) {
      return { ok: false, blocked: true, courseCount };
    }

    if (targetCategoryId) {
      if (targetCategoryId === id) {
        throw new Error(
          "Target category must be different from the category being deleted."
        );
      }
      const targetDoc = await adminDb
        .collection(categoriesCollection)
        .doc(targetCategoryId)
        .get();
      if (!targetDoc.exists) {
        throw new Error("Selected target category does not exist.");
      }
    }

    const timestamp = nowIso();
    const batch = adminDb.batch();

    for (const doc of affectedSnapshot.docs) {
      if (targetCategoryId) {
        batch.set(
          doc.ref,
          {
            category: targetCategoryId,
            updatedAt: timestamp,
            updatedBy: actorEmail ?? null,
          },
          { merge: true }
        );
      } else {
        batch.set(
          doc.ref,
          {
            isArchived: true,
            updatedAt: timestamp,
            updatedBy: actorEmail ?? null,
          },
          { merge: true }
        );
      }
    }

    batch.delete(adminDb.collection(categoriesCollection).doc(id));
    await batch.commit();

    invalidateCollectionCache(categoriesCollection);
    invalidateCollectionCache(programsCollection);

    return {
      ok: true,
      reassignedCount: targetCategoryId ? courseCount : 0,
      archivedCount: targetCategoryId ? 0 : courseCount,
    };
  }

  await deleteCategory(id);
  return { ok: true, reassignedCount: 0, archivedCount: 0 };
}

export async function readPrograms(includeArchived = false): Promise<Program[]> {
  const cacheKey = `${programsCollection}:${includeArchived ? "all" : "active"}`;

  return loadWithCache(cacheKey, async () => {
    if (includeArchived) {
      const snapshot = await adminDb.collection(programsCollection).get();
      if (snapshot.empty) {
        return fallbackOnEmptyCollection(PROGRAMS);
      }

      return snapshot.docs.map((doc) => doc.data() as Program);
    }

    const activeSnapshot = await adminDb
      .collection(programsCollection)
      .where("isArchived", "==", false)
      .get();

    if (!activeSnapshot.empty) {
      return activeSnapshot.docs
        .map((doc) => doc.data() as Program)
        .filter((item) => item.isDraft !== true);
    }

    const fullSnapshot = await adminDb.collection(programsCollection).get();
    if (fullSnapshot.empty) {
      return fallbackOnEmptyCollection(PROGRAMS);
    }

    const items = fullSnapshot.docs.map((doc) => doc.data() as Program);
    return items.filter((item) => item.isArchived !== true && item.isDraft !== true);
  });
}

export async function readProgramById(id: string): Promise<Program | null> {
  const trimmed = id.trim();
  if (!trimmed) {
    return null;
  }

  const doc = await adminDb.collection(programsCollection).doc(trimmed).get();
  if (doc.exists) {
    return doc.data() as Program;
  }

  return PROGRAMS.find((program) => program.id === trimmed) ?? null;
}

export async function upsertProgram(data: Program, actorEmail?: string) {
  const payload = prepareRecordForWrite(
    withAuditFields(
      { ...data, isDraft: data.isDraft ?? false, isArchived: data.isArchived ?? false },
      actorEmail
    ),
    OPTIONAL_PROGRAM_KEYS,
    true
  );

  await adminDb
    .collection(programsCollection)
    .doc(data.id)
    .set(payload, { merge: true });

  invalidateCollectionCache(programsCollection);
}

export async function createProgram(
  data: Omit<Program, "id">,
  actorEmail?: string
): Promise<Program> {
  const ref = adminDb.collection(programsCollection).doc();
  const record: Program = {
    ...data,
    id: ref.id,
  };

  const payload = prepareRecordForWrite(
    withAuditFields(
      { ...record, isDraft: record.isDraft ?? false, isArchived: record.isArchived ?? false },
      actorEmail
    ),
    OPTIONAL_PROGRAM_KEYS,
    false
  );

  await ref.set(payload, { merge: true });

  invalidateCollectionCache(programsCollection);
  return record;
}

export async function setProgramArchived(
  id: string,
  isArchived: boolean,
  actorEmail?: string
) {
  await adminDb.collection(programsCollection).doc(id).set(
    {
      isArchived,
      updatedAt: nowIso(),
      updatedBy: actorEmail ?? null,
    },
    { merge: true }
  );

  invalidateCollectionCache(programsCollection);
}

export async function setProgramDraft(
  id: string,
  isDraft: boolean,
  actorEmail?: string
) {
  await adminDb.collection(programsCollection).doc(id).set(
    {
      isDraft,
      ...(isDraft ? {} : { isArchived: false }),
      updatedAt: nowIso(),
      updatedBy: actorEmail ?? null,
    },
    { merge: true }
  );

  invalidateCollectionCache(programsCollection);
}

export async function bulkUpdatePrograms(
  options: {
    ids: string[];
    category?: string;
    isArchived?: boolean;
    isDraft?: boolean;
  },
  actorEmail?: string
) {
  const uniqueIds = Array.from(
    new Set(options.ids.map((id) => id.trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) {
    return;
  }

  const patch: Record<string, unknown> = {
    updatedAt: nowIso(),
    updatedBy: actorEmail ?? null,
  };

  if (typeof options.category === "string" && options.category.trim()) {
    patch.category = options.category.trim();
  }
  if (typeof options.isArchived === "boolean") {
    patch.isArchived = options.isArchived;
  }
  if (typeof options.isDraft === "boolean") {
    patch.isDraft = options.isDraft;
    if (!options.isDraft && options.isArchived === undefined) {
      patch.isArchived = false;
    }
  }

  const batch = adminDb.batch();
  for (const id of uniqueIds) {
    batch.set(adminDb.collection(programsCollection).doc(id), patch, { merge: true });
  }

  await batch.commit();
  invalidateCollectionCache(programsCollection);
}

export async function reorderPrograms(orderedIds: string[], actorEmail?: string) {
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
      adminDb.collection(programsCollection).doc(id),
      {
        sortOrder: index,
        updatedAt: timestamp,
        updatedBy: actorEmail ?? null,
      },
      { merge: true }
    );
  });

  await batch.commit();
  invalidateCollectionCache(programsCollection);
}

export async function deleteProgram(id: string) {
  await adminDb.collection(programsCollection).doc(id).delete();
  invalidateCollectionCache(programsCollection);
}
