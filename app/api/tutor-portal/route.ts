import { NextRequest, NextResponse } from "next/server";
import { verifyGoogleUserToken } from "@/lib/admin-auth";
import { guardPublicMutation } from "@/lib/rate-limit";
import {
  createTutorSubmission,
  findPendingSubmissionForTutor,
  findTutorByAccountEmail,
  upsertTutor,
} from "@/lib/catalog-store";
import { isAllowedReviewMediaUrl } from "@/lib/cloudinary";
import {
  getYouTubeEmbedUrl,
  normalizeTutorCustomHighlights,
  normalizeTutorCvImages,
  normalizeTutorEducation,
  normalizeTutorSocialLinks,
  type TutorGender,
  type TutorMember,
  type TutorSubmissionProposedData,
  type TutorTeachingMode,
} from "@/lib/tutors";

function cleanString(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.slice(0, maxLen);
}

function cleanStringList(value: unknown, maxItems = 12, maxItemLen = 60): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const items = value
    .map((entry) => (typeof entry === "string" ? entry.trim().slice(0, maxItemLen) : ""))
    .filter(Boolean)
    .slice(0, maxItems);
  return items.length > 0 ? items : null;
}

export async function GET(request: NextRequest) {
  let user;
  try {
    user = await verifyGoogleUserToken(request);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const tutor = await findTutorByAccountEmail(user.email);
    if (!tutor) {
      return NextResponse.json(
        {
          registered: false,
          email: user.email,
          error:
            "This Google account is not linked to an active Scholarlink tutor profile yet. Ask Admin to register your Gmail on your profile, or apply to become a tutor.",
        },
        { status: 403 }
      );
    }

    const pendingSubmission = await findPendingSubmissionForTutor(tutor.id);

    return NextResponse.json({
      registered: true,
      email: user.email,
      tutor,
      pendingSubmission,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to load tutor profile." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const blocked = guardPublicMutation(request, {
    key: "tutor-portal-submit",
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) {
    return blocked;
  }

  let user;
  try {
    user = await verifyGoogleUserToken(request);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const tutor = await findTutorByAccountEmail(user.email);
    if (!tutor) {
      return NextResponse.json(
        {
          error:
            "This Google account is not authorized to edit a Scholarlink tutor profile.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      submitterNote?: string | null;
      proposed?: Partial<TutorSubmissionProposedData>;
    };

    const proposedInput = body.proposed ?? {};
    const name = cleanString(proposedInput.name, 100);
    const role = cleanString(proposedInput.role, 100);
    const degree = cleanString(proposedInput.degree, 140);
    const gender: TutorGender = proposedInput.gender === "male" ? "male" : "female";

    if (!name || !role || !degree) {
      return NextResponse.json(
        { error: "Full name, role/title, and qualification/degree are required." },
        { status: 400 }
      );
    }

    let imageUrl: string | null = null;
    if (typeof proposedInput.image === "string" && proposedInput.image.trim()) {
      const rawUrl = proposedInput.image.trim();
      if (
        rawUrl.startsWith("/") ||
        rawUrl.startsWith("https://") ||
        isAllowedReviewMediaUrl(rawUrl, "photo")
      ) {
        imageUrl = rawUrl.slice(0, 500);
      } else {
        return NextResponse.json(
          { error: "Profile photo must be a valid HTTPS image URL." },
          { status: 400 }
        );
      }
    }

    const rawExp = proposedInput.experienceYears;
    const experienceYears =
      typeof rawExp === "number" && Number.isFinite(rawExp) && rawExp >= 0 && rawExp <= 60
        ? Math.round(rawExp)
        : null;

    const teachingMode: TutorTeachingMode =
      proposedInput.teachingMode === "Hybrid" || proposedInput.teachingMode === "In-person"
        ? proposedInput.teachingMode
        : "Online";

    const rawVideo = cleanString(proposedInput.introVideoUrl, 300);
    if (rawVideo && !getYouTubeEmbedUrl(rawVideo)) {
      return NextResponse.json(
        { error: "Intro video must be a valid YouTube or YouTube Shorts link." },
        { status: 400 }
      );
    }

    const normalizedProposed: TutorSubmissionProposedData = {
      name,
      role,
      degree,
      gender,
      image: imageUrl,
      imagePublicId: cleanString(proposedInput.imagePublicId, 240),
      phone: cleanString(proposedInput.phone, 40),
      email: cleanString(proposedInput.email, 120),
      bio: cleanString(proposedInput.bio, 1200),
      expertise: cleanStringList(proposedInput.expertise, 12, 50),
      experienceYears,
      languages: cleanStringList(proposedInput.languages, 8, 40),
      teachingMode,
      availability: cleanString(proposedInput.availability, 160),
      showPhonePublicly: Boolean(proposedInput.showPhonePublicly),
      showEmailPublicly: Boolean(proposedInput.showEmailPublicly),
      cvImages: normalizeTutorCvImages(proposedInput.cvImages),
      introVideoUrl: rawVideo,
      curricula: cleanStringList(proposedInput.curricula, 10, 50),
      teachingHighlights: cleanStringList(proposedInput.teachingHighlights, 5, 160),
      education: normalizeTutorEducation(proposedInput.education),
      customHighlights: normalizeTutorCustomHighlights(proposedInput.customHighlights),
      socialLinks: normalizeTutorSocialLinks(proposedInput.socialLinks),
    };

    // Trusted tutor auto-approve path (only if explicitly enabled by Admin)
    if (tutor.autoApproveEdits) {
      const updatedMember: TutorMember = {
        ...tutor,
        name: normalizedProposed.name,
        role: normalizedProposed.role,
        degree: normalizedProposed.degree,
        gender: normalizedProposed.gender,
        image: normalizedProposed.image ?? null,
        phone: normalizedProposed.phone ?? null,
        email: normalizedProposed.email ?? null,
        bio: normalizedProposed.bio ?? null,
        expertise: normalizedProposed.expertise ?? null,
        experienceYears: normalizedProposed.experienceYears ?? null,
        languages: normalizedProposed.languages ?? null,
        teachingMode: normalizedProposed.teachingMode ?? "Online",
        availability: normalizedProposed.availability ?? null,
        showPhonePublicly: Boolean(normalizedProposed.showPhonePublicly),
        showEmailPublicly: Boolean(normalizedProposed.showEmailPublicly),
        cvImages: normalizedProposed.cvImages ?? null,
        introVideoUrl: normalizedProposed.introVideoUrl ?? null,
        curricula: normalizedProposed.curricula ?? null,
        teachingHighlights: normalizedProposed.teachingHighlights ?? null,
        education: normalizedProposed.education ?? null,
        customHighlights: normalizedProposed.customHighlights ?? null,
        socialLinks: normalizedProposed.socialLinks ?? null,
        // Publish automatically once an invited tutor completes and saves their profile
        isDraft: false,
        isArchived: false,
      };
      await upsertTutor(updatedMember, user.email);
      return NextResponse.json({
        ok: true,
        autoApproved: true,
        tutor: updatedMember,
      });
    }

    const created = await createTutorSubmission({
      submissionType: "update",
      targetTutorId: tutor.id,
      targetTutorName: tutor.name ?? null,
      submitterNote: cleanString(body.submitterNote, 400),
      submitterEmail: user.email,
      submitterUid: user.uid,
      proposed: normalizedProposed,
    });

    return NextResponse.json(
      { ok: true, autoApproved: false, id: created.id },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to submit profile update." },
      { status: 500 }
    );
  }
}
