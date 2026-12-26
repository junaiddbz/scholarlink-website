import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { isAnnouncementActive } from "@/lib/announcements";
import { inferCategoryProgramType, inferProgramType } from "@/lib/programs";
import {
  listTutorApplications,
  listTutorRequests,
  listTutorSubmissions,
  readAnnouncements,
  readCategories,
  readPrograms,
  readReviews,
  readTutors,
} from "@/lib/catalog-store";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);

    const [
      reviews,
      tutorSubmissions,
      tutorApplications,
      tutorRequests,
      programs,
      tutors,
      categories,
      announcements,
    ] = await Promise.all([
      readReviews(true),
      listTutorSubmissions().catch(() => []),
      listTutorApplications().catch(() => []),
      listTutorRequests().catch(() => []),
      readPrograms(true),
      readTutors(true),
      readCategories(true),
      readAnnouncements(true),
    ]);

    const nowMs = Date.now();

    const publishedReviewsList = reviews.filter((r) => r.isPublished);
    const pendingReviewsList = reviews.filter((r) => !r.isPublished);

    const ratedReviews = publishedReviewsList.filter(
      (r) => typeof r.rating === "number" && r.rating > 0
    );
    const averageRating =
      ratedReviews.length > 0
        ? Number(
            (
              ratedReviews.reduce((acc, r) => acc + r.rating, 0) /
              ratedReviews.length
            ).toFixed(1)
          )
        : null;

    const activeProgramsList = programs.filter((c) => !c.isArchived && !c.isDraft);
    const activeTutoringPrograms = activeProgramsList.filter(
      (c) => inferProgramType(c) === "tutoring"
    ).length;
    const activeCoursePrograms = activeProgramsList.length - activeTutoringPrograms;

    const recentRequests = tutorRequests
      .filter((r) => r.status !== "archived")
      .slice(0, 4)
      .map((r) => ({
        id: r.id,
        referenceCode: r.referenceCode,
        studentName: r.studentName,
        programSummary:
          r.targetSubjects?.length > 0
            ? r.targetSubjects.slice(0, 2).join(", ") +
              (r.targetSubjects.length > 2
                ? ` +${r.targetSubjects.length - 2}`
                : "")
            : r.sourceCourseTitle || r.currentGrade || "General Inquiry",
        status: r.status,
        guardianPhone: r.guardianPhone,
        submittedAt: r.submittedAt,
      }));

    const data = {
      pendingReviews: pendingReviewsList.length,
      publishedReviews: publishedReviewsList.length,
      averageRating,
      pendingTutorSubmissions: tutorSubmissions.filter((s) => s.status === "pending")
        .length,
      newTutorApplications: tutorApplications.filter((a) => a.status === "new").length,
      newTutorRequests: tutorRequests.filter((r) => r.status === "new").length,
      scheduledTutorRequests: tutorRequests.filter((r) => r.status === "scheduled")
        .length,
      enrolledTutorRequests: tutorRequests.filter((r) => r.status === "enrolled")
        .length,
      totalTutorRequests: tutorRequests.length,
      activeCourses: activeProgramsList.length,
      activeTutoringPrograms,
      activeCoursePrograms,
      totalCourses: programs.length,
      activeTutors: tutors.filter((f) => !f.isArchived && !f.isDraft).length,
      totalTutors: tutors.length,
      activeCategories: categories.filter(
        (c) =>
          !c.isArchived &&
          !c.isDraft &&
          inferCategoryProgramType(c) === "course"
      ).length,
      liveAnnouncements: announcements.filter((a) => isAnnouncementActive(a, nowMs))
        .length,
      totalAnnouncements: announcements.length,
      recentRequests,
      syncedAt: new Date(nowMs).toISOString(),
      loaded: true,
    };

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }
}
