import type { ReviewItem } from "@/lib/reviews";
import { getTutorName, type TutorMember } from "@/lib/tutors";

export interface TutorReviewStats {
  count: number;
  avgRating: number | null;
  reviews: ReviewItem[];
}

function normalizeNameToken(value?: string | null): string {
  if (!value) return "";
  return value
    .toLowerCase()
    .replace(/\b(ms|mr|mrs|dr|prof|sir|maam|miss)\.?\s*/g, "")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchTutorReviews(
  tutor: TutorMember,
  reviews: ReviewItem[]
): ReviewItem[] {
  if (!reviews.length) return [];
  const tutorId = tutor.id?.trim();
  const tutorNameNorm = normalizeNameToken(getTutorName(tutor));

  return reviews.filter((review) => {
    if (review.teacherId?.trim()) {
      return review.teacherId.trim() === tutorId;
    }
    const revTeacherNorm = normalizeNameToken(review.teacherName);
    if (!revTeacherNorm || !tutorNameNorm) return false;
    return (
      revTeacherNorm === tutorNameNorm ||
      (revTeacherNorm.length >= 5 && tutorNameNorm.includes(revTeacherNorm)) ||
      (tutorNameNorm.length >= 5 && revTeacherNorm.includes(tutorNameNorm))
    );
  });
}

export function getTutorReviewStats(
  tutor: TutorMember,
  reviews: ReviewItem[]
): TutorReviewStats {
  const matched = matchTutorReviews(tutor, reviews);
  if (!matched.length) {
    return { count: 0, avgRating: null, reviews: [] };
  }
  const total = matched.reduce(
    (sum, item) => sum + (item.teacherRating ?? item.rating ?? 5),
    0
  );
  return {
    count: matched.length,
    avgRating: Math.round((total / matched.length) * 10) / 10,
    reviews: matched,
  };
}
