import { adminDb } from "@/lib/firebase-admin";
import type {
  TutorRequestRecord,
  TutorRequestStatus,
} from "@/lib/tutor-request";
import { nowIso } from "@/lib/store/cache";

const tutorRequestsCollection = "tutor_requests";

function generateReferenceCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `SL-${num}`;
}

export async function listTutorRequests(
  status?: TutorRequestStatus
): Promise<TutorRequestRecord[]> {
  const snapshot = await adminDb.collection(tutorRequestsCollection).get();
  if (snapshot.empty) {
    return [];
  }

  return snapshot.docs
    .map((doc) => doc.data() as TutorRequestRecord)
    .filter((item) => (status ? item.status === status : true))
    .sort(
      (a, b) =>
        (Date.parse(b.submittedAt) || 0) - (Date.parse(a.submittedAt) || 0)
    );
}

export async function createTutorRequest(
  data: Omit<
    TutorRequestRecord,
    "id" | "referenceCode" | "status" | "submittedAt" | "updatedAt" | "updatedBy"
  >
): Promise<TutorRequestRecord> {
  const ref = adminDb.collection(tutorRequestsCollection).doc();
  const now = nowIso();
  const record: TutorRequestRecord = {
    ...data,
    id: ref.id,
    referenceCode: generateReferenceCode(),
    status: "new",
    adminNotes: null,
    submittedAt: now,
    updatedAt: now,
    updatedBy: null,
  };
  await ref.set(record);
  return record;
}

export async function updateTutorRequest(
  id: string,
  patch: Partial<Pick<TutorRequestRecord, "status" | "adminNotes">>,
  actorEmail?: string
) {
  await adminDb
    .collection(tutorRequestsCollection)
    .doc(id)
    .set(
      {
        ...patch,
        updatedAt: nowIso(),
        updatedBy: actorEmail ?? null,
      },
      { merge: true }
    );
}

export async function deleteTutorRequest(id: string) {
  await adminDb.collection(tutorRequestsCollection).doc(id).delete();
}
