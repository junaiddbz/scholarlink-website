import { NextRequest, NextResponse } from "next/server";
import { verifyReviewerToken } from "@/lib/admin-auth";
import { findCountryByCodeOrName } from "@/lib/countries";
import { guardPublicMutation } from "@/lib/rate-limit";
import {
  createReview,
  findExistingSubmittedReview,
  getReviewInviteByToken,
  markReviewInviteUsed,
  readPrograms,
  readTutors,
} from "@/lib/catalog-store";
import { getTutorName } from "@/lib/tutors";
import {
  isAllowedReviewMediaUrl,
  REVIEW_UPLOAD_FOLDER,
} from "@/lib/cloudinary";
import type { ReviewItem, ReviewMediaType } from "@/lib/reviews";

function sanitizeText(value: unknown, maxLength: number) {
  if (typeof value !== "string") {
    return "";
  }
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLength);
}

function parseStarRating(value: unknown): ReviewItem["rating"] | null {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    return null;
  }
  return num as ReviewItem["rating"];
}

export async function POST(request: NextRequest) {
  const blocked = guardPublicMutation(request, {
    key: "reviews-submit",
    limit: 6,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) {
    return blocked;
  }

  try {
    const reviewer = await verifyReviewerToken(request);
    const body = (await request.json()) as Record<string, unknown>;

    // Silent honeypot check
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json({ ok: true, pendingApproval: true });
    }

    const rawRole = sanitizeText(body.authorRole, 20);
    const requestedRole =
      rawRole === "Student" ? "Student" : rawRole === "Parent" ? "Parent" : "";

    const fallbackName =
      typeof reviewer.name === "string" ? reviewer.name.trim() : "";
    const authorName = sanitizeText(body.authorName || fallbackName, 60);
    if (authorName.length < 2) {
      return NextResponse.json(
        { error: "Please provide a display name (at least 2 characters)." },
        { status: 400 }
      );
    }

    const showEmailPublicly = body.showEmailPublicly !== false;
    const rawLocation = sanitizeText(body.location, 60);
    const locationParts = rawLocation
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const candidateCountry =
      locationParts.length > 0 ? locationParts[locationParts.length - 1] : "";
    const matchedCountry = findCountryByCodeOrName(candidateCountry);
    if (!matchedCountry) {
      return NextResponse.json(
        { error: "Please select a valid country from the suggestions." },
        { status: 400 }
      );
    }
    const cityPart =
      locationParts.length > 1
        ? locationParts.slice(0, -1).join(", ").slice(0, 35)
        : "";
    const location = cityPart ? `${cityPart}, ${matchedCountry}` : matchedCountry;
    const rawInviteToken = sanitizeText(body.inviteToken, 64) || null;
    let verifiedInviteToken: string | null = null;
    let lockedInvite: Awaited<ReturnType<typeof getReviewInviteByToken>> = null;

    if (rawInviteToken) {
      const invite = await getReviewInviteByToken(rawInviteToken);
      const expiresMs = invite ? Date.parse(invite.expiresAt) : 0;
      const isActiveInvite =
        Boolean(invite) &&
        !invite?.usedAt &&
        (!expiresMs || Date.now() <= expiresMs);
      if (isActiveInvite && invite) {
        verifiedInviteToken = invite.token;
        lockedInvite = invite;
      }
    }

    // Enforce locked fields from admin-issued private invite when present
    const authorRole = lockedInvite?.expectedRole || requestedRole;
    if (!authorRole) {
      return NextResponse.json(
        { error: "Please select whether you are a Parent or Student." },
        { status: 400 }
      );
    }

    const requestedCourseId = sanitizeText(body.courseId, 80) || null;
    const requestedTeacherId = sanitizeText(body.teacherId, 80) || null;

    let courseId = lockedInvite?.courseId ?? requestedCourseId;
    let courseTitle =
      lockedInvite?.courseTitle || sanitizeText(body.courseTitle ?? body.program, 100);

    let teacherId = lockedInvite?.teacherId ?? requestedTeacherId;
    let teacherName =
      lockedInvite?.teacherName ?? (sanitizeText(body.teacherName, 80) || null);

    // When not pre-bound by an admin invite, enforce strict selection from live catalog & tutors
    const needsCourseLookup = !(lockedInvite?.courseId || lockedInvite?.courseTitle);
    const needsTeacherLookup = !(lockedInvite?.teacherId || lockedInvite?.teacherName);

    if (needsCourseLookup || needsTeacherLookup) {
      const [activePrograms, activeTutors] = await Promise.all([
        needsCourseLookup ? readPrograms(false) : Promise.resolve([]),
        needsTeacherLookup ? readTutors(false) : Promise.resolve([]),
      ]);

      if (needsCourseLookup) {
        const matchedProgram = activePrograms.find(
          (item) => item.id === requestedCourseId
        );
        if (!matchedProgram) {
          return NextResponse.json(
            { error: "Please select a valid course or program from the suggestions." },
            { status: 400 }
          );
        }
        courseId = matchedProgram.id;
        courseTitle = matchedProgram.title;
      }

      if (needsTeacherLookup) {
        const matchedTutor = activeTutors.find(
          (item) => item.id === requestedTeacherId
        );
        if (!matchedTutor) {
          return NextResponse.json(
            { error: "Please select a valid teacher / tutor from the suggestions." },
            { status: 400 }
          );
        }
        teacherId = matchedTutor.id;
        teacherName = getTutorName(matchedTutor);
      }
    }

    if (courseTitle.length < 2) {
      return NextResponse.json(
        { error: "Please select the course or program you are reviewing." },
        { status: 400 }
      );
    }

    if (!teacherName || teacherName.length < 2) {
      return NextResponse.json(
        { error: "Please select the tutor you studied with." },
        { status: 400 }
      );
    }

    const rating = parseStarRating(body.rating);
    if (!rating) {
      return NextResponse.json(
        { error: "Please select a Program rating between 1 and 5 stars." },
        { status: 400 }
      );
    }

    const parsedTeacherRating = parseStarRating(body.teacherRating);
    if (!parsedTeacherRating) {
      return NextResponse.json(
        { error: "Please select a Teacher rating between 1 and 5 stars." },
        { status: 400 }
      );
    }
    const teacherRating: ReviewItem["rating"] = parsedTeacherRating;

    const content = sanitizeText(body.content, 800);
    if (content.length < 20) {
      return NextResponse.json(
        { error: "Please write at least 20 characters in your review." },
        { status: 400 }
      );
    }

    const rawMediaType = sanitizeText(body.mediaType, 16);
    const mediaType: ReviewMediaType =
      rawMediaType === "photo" || rawMediaType === "video"
        ? rawMediaType
        : "none";

    const rawMediaUrl = sanitizeText(body.mediaUrl, 500) || null;
    const rawStoragePath = sanitizeText(body.mediaStoragePath, 240) || null;

    if (mediaType !== "none") {
      if (!rawMediaUrl || !isAllowedReviewMediaUrl(rawMediaUrl, mediaType)) {
        return NextResponse.json(
          {
            error:
              "Attached media must be uploaded via the review uploader or be a valid YouTube link.",
          },
          { status: 400 }
        );
      }
    }

    const safeStoragePath =
      mediaType !== "none" &&
      rawStoragePath &&
      rawStoragePath.startsWith(`${REVIEW_UPLOAD_FOLDER}/`)
        ? rawStoragePath
        : null;

    // Duplicate prevention per Google user + course + teacher
    const existing = await findExistingSubmittedReview(
      reviewer.uid,
      courseId ?? courseTitle,
      teacherId
    );
    if (existing) {
      return NextResponse.json(
        {
          error:
            "You have already submitted a review for this course and teacher. Thank you for your feedback!",
        },
        { status: 409 }
      );
    }

    const created = await createReview(
      {
        authorName,
        authorRole,
        location,
        program: courseTitle,
        courseId,
        courseTitle,
        teacherId,
        teacherName,
        content,
        rating,
        teacherRating,
        source: "submitted",
        mediaType,
        mediaUrl: mediaType === "none" ? null : rawMediaUrl,
        mediaStoragePath: safeStoragePath,
        isVerifiedGoogle: true,
        isInvitedFamily: Boolean(verifiedInviteToken),
        showEmailPublicly,
        publicEmail: showEmailPublicly ? (reviewer.email ?? null) : null,
        inviteId: verifiedInviteToken,
        reviewerUid: reviewer.uid,
        reviewerEmail: reviewer.email ?? null,
        reviewerPhotoUrl:
          typeof reviewer.picture === "string" ? reviewer.picture : null,
        // Always force moderation server-side
        isPublished: false,
        isFeatured: false,
      },
      reviewer.email
    );

    if (verifiedInviteToken) {
      await markReviewInviteUsed(verifiedInviteToken, created.id);
    }

    return NextResponse.json(
      {
        ok: true,
        id: created.id,
        pendingApproval: true,
        isInvitedFamily: Boolean(verifiedInviteToken),
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to submit review.";
    const isAuthError =
      message.toLowerCase().includes("sign in") ||
      message.toLowerCase().includes("token") ||
      message.toLowerCase().includes("google");
    return NextResponse.json(
      { error: message },
      { status: isAuthError ? 401 : 500 }
    );
  }
}
