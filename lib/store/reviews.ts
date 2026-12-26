import crypto from "node:crypto";
import { adminDb } from "@/lib/firebase-admin";
import { REVIEWS, type ReviewInvite, type ReviewItem } from "@/lib/reviews";
import {
  fallbackOnEmptyCollection,
  invalidateCollectionCache,
  loadWithCache,
  nowIso,
  withAuditFields,
} from "@/lib/store/cache";

const reviewsCollection = "reviews";
const reviewInvitesCollection = "review_invites";

export async function readReviews(includeUnpublished = false): Promise<ReviewItem[]> {
  const cacheKey = `${reviewsCollection}:${includeUnpublished ? "all" : "published"}`;

  return loadWithCache(cacheKey, async () => {
    if (includeUnpublished) {
      const snapshot = await adminDb.collection(reviewsCollection).get();
      if (snapshot.empty) {
        return fallbackOnEmptyCollection(REVIEWS);
      }

      return snapshot.docs.map((doc) => doc.data() as ReviewItem);
    }

    const publishedSnapshot = await adminDb
      .collection(reviewsCollection)
      .where("isPublished", "==", true)
      .get();

    if (!publishedSnapshot.empty) {
      return publishedSnapshot.docs.map((doc) => doc.data() as ReviewItem);
    }

    const fullSnapshot = await adminDb.collection(reviewsCollection).get();
    if (fullSnapshot.empty) {
      return fallbackOnEmptyCollection(REVIEWS.filter((item) => item.isPublished));
    }

    const items = fullSnapshot.docs.map((doc) => doc.data() as ReviewItem);
    return items.filter((item) => item.isPublished);
  });
}

export async function upsertReview(data: ReviewItem, actorEmail?: string) {
  await adminDb
    .collection(reviewsCollection)
    .doc(data.id)
    .set(withAuditFields(data, actorEmail), { merge: true });

  invalidateCollectionCache(reviewsCollection);
}

export async function createReview(
  data: Omit<ReviewItem, "id">,
  actorEmail?: string
): Promise<ReviewItem> {
  const ref = adminDb.collection(reviewsCollection).doc();
  const record: ReviewItem = {
    ...data,
    id: ref.id,
  };

  await ref.set(withAuditFields(record, actorEmail), { merge: true });
  invalidateCollectionCache(reviewsCollection);
  return record;
}

export async function getReviewById(id: string): Promise<ReviewItem | null> {
  const doc = await adminDb.collection(reviewsCollection).doc(id).get();
  if (!doc.exists) {
    return null;
  }
  return doc.data() as ReviewItem;
}

export async function findExistingSubmittedReview(
  reviewerUid: string,
  courseId: string | null,
  teacherId: string | null
): Promise<ReviewItem | null> {
  const snapshot = await adminDb
    .collection(reviewsCollection)
    .where("reviewerUid", "==", reviewerUid)
    .get();

  if (snapshot.empty) {
    return null;
  }

  const normalizedCourse = (courseId ?? "").trim().toLowerCase();
  const normalizedTeacher = (teacherId ?? "").trim().toLowerCase();

  for (const doc of snapshot.docs) {
    const item = doc.data() as ReviewItem;
    const itemCourse = (item.courseId ?? item.program ?? "").trim().toLowerCase();
    const itemTeacher = (item.teacherId ?? "").trim().toLowerCase();
    if (itemCourse === normalizedCourse && itemTeacher === normalizedTeacher) {
      return item;
    }
  }

  return null;
}

export async function deleteReview(id: string) {
  await adminDb.collection(reviewsCollection).doc(id).delete();
  invalidateCollectionCache(reviewsCollection);
}

export async function createReviewInvite(
  data: {
    note?: string | null;
    courseId?: string | null;
    courseTitle?: string | null;
    teacherId?: string | null;
    teacherName?: string | null;
    expectedRole?: "Parent" | "Student" | null;
    expiresInDays?: number;
  },
  actorEmail?: string
): Promise<ReviewInvite> {
  const token = crypto.randomBytes(9).toString("base64url");
  const createdAt = nowIso();
  const days = Math.min(Math.max(data.expiresInDays ?? 14, 1), 60);
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  const record: ReviewInvite = {
    token,
    note: data.note?.trim() || null,
    courseId: data.courseId?.trim() || null,
    courseTitle: data.courseTitle?.trim() || null,
    teacherId: data.teacherId?.trim() || null,
    teacherName: data.teacherName?.trim() || null,
    expectedRole: data.expectedRole ?? null,
    createdBy: actorEmail ?? null,
    createdAt,
    expiresAt,
    usedAt: null,
    usedByReviewId: null,
  };

  await adminDb.collection(reviewInvitesCollection).doc(token).set(record);
  return record;
}

export async function getReviewInviteByToken(token: string): Promise<ReviewInvite | null> {
  const clean = token.trim();
  if (!clean || !/^[A-Za-z0-9_-]{6,64}$/.test(clean)) {
    return null;
  }
  const doc = await adminDb.collection(reviewInvitesCollection).doc(clean).get();
  if (!doc.exists) {
    return null;
  }
  return doc.data() as ReviewInvite;
}

export async function listReviewInvites(limitCount = 25): Promise<ReviewInvite[]> {
  const snapshot = await adminDb.collection(reviewInvitesCollection).get();
  if (snapshot.empty) {
    return [];
  }
  return snapshot.docs
    .map((doc) => doc.data() as ReviewInvite)
    .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0))
    .slice(0, limitCount);
}

export async function markReviewInviteUsed(token: string, reviewId: string) {
  await adminDb.collection(reviewInvitesCollection).doc(token).set(
    {
      usedAt: nowIso(),
      usedByReviewId: reviewId,
    },
    { merge: true }
  );
}

export async function deleteReviewInvite(token: string) {
  await adminDb.collection(reviewInvitesCollection).doc(token).delete();
}
