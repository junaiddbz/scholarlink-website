import { adminDb } from "@/lib/firebase-admin";
import {
  isAnnouncementActive,
  sortAnnouncements,
  type AnnouncementItem,
} from "@/lib/announcements";
import {
  invalidateCollectionCache,
  loadWithCache,
  withAuditFields,
} from "@/lib/store/cache";

const announcementsCollection = "announcements";

export async function readAnnouncements(
  includeUnpublished = false
): Promise<AnnouncementItem[]> {
  const cacheKey = `${announcementsCollection}:${includeUnpublished ? "all" : "active"}`;

  return loadWithCache(cacheKey, async () => {
    const nowMs = Date.now();

    if (includeUnpublished) {
      const snapshot = await adminDb.collection(announcementsCollection).get();
      if (snapshot.empty) {
        return [];
      }

      const items = snapshot.docs.map((doc) => doc.data() as AnnouncementItem);
      return sortAnnouncements(items);
    }

    const publishedSnapshot = await adminDb
      .collection(announcementsCollection)
      .where("isPublished", "==", true)
      .get();

    if (!publishedSnapshot.empty) {
      const activeItems = publishedSnapshot.docs
        .map((doc) => doc.data() as AnnouncementItem)
        .filter((item) => isAnnouncementActive(item, nowMs));
      return sortAnnouncements(activeItems);
    }

    const fullSnapshot = await adminDb.collection(announcementsCollection).get();
    if (fullSnapshot.empty) {
      return [];
    }

    const items = fullSnapshot.docs
      .map((doc) => doc.data() as AnnouncementItem)
      .filter((item) => isAnnouncementActive(item, nowMs));
    return sortAnnouncements(items);
  });
}

export async function upsertAnnouncement(data: AnnouncementItem, actorEmail?: string) {
  await adminDb
    .collection(announcementsCollection)
    .doc(data.id)
    .set(withAuditFields(data, actorEmail), { merge: true });

  invalidateCollectionCache(announcementsCollection);
}

export async function createAnnouncement(
  data: Omit<AnnouncementItem, "id">,
  actorEmail?: string
): Promise<AnnouncementItem> {
  const ref = adminDb.collection(announcementsCollection).doc();
  const record: AnnouncementItem = {
    ...data,
    id: ref.id,
  };

  await ref.set(withAuditFields(record, actorEmail), { merge: true });
  invalidateCollectionCache(announcementsCollection);
  return record;
}

export async function deleteAnnouncement(id: string) {
  await adminDb.collection(announcementsCollection).doc(id).delete();
  invalidateCollectionCache(announcementsCollection);
}
