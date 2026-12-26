import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  createTutor,
  deleteTutorSubmission,
  getTutorById,
  getTutorSubmissionById,
  listTutorSubmissions,
  updateTutorSubmissionStatus,
  upsertTutor,
} from "@/lib/catalog-store";
import { destroyCloudinaryAsset } from "@/lib/cloudinary";
import type {
  TutorGroup,
  TutorMember,
  TutorSubmissionProposedData,
} from "@/lib/tutors";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const data = await listTutorSubmissions();
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const body = (await request.json()) as {
      id?: string;
      action?: "approve" | "reject";
      overrides?: Partial<TutorSubmissionProposedData>;
      group?: TutorGroup;
      link?: string;
      accountEmail?: string | null;
      autoApproveEdits?: boolean;
    };

    const id = body.id?.trim();
    if (!id || (body.action !== "approve" && body.action !== "reject")) {
      return NextResponse.json(
        { error: "Submission id and valid action ('approve' | 'reject') are required." },
        { status: 400 }
      );
    }

    const submission = await getTutorSubmissionById(id);
    if (!submission) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    if (body.action === "reject") {
      if (submission.proposed.imagePublicId) {
        try {
          await destroyCloudinaryAsset(submission.proposed.imagePublicId, "photo");
        } catch {
          // Best-effort Cloudinary cleanup
        }
      }
      await updateTutorSubmissionStatus(id, "rejected", admin.email);
      return NextResponse.json({ ok: true, status: "rejected" });
    }

    const merged: TutorSubmissionProposedData = {
      ...submission.proposed,
      ...(body.overrides ?? {}),
    };

    const targetId = submission.targetTutorId ?? submission.targetFacultyId ?? null;
    let appliedTutorId = targetId ?? "";

    if (submission.submissionType === "update" && targetId) {
      const existing = await getTutorById(targetId);
      if (existing) {
        const updatedMember: TutorMember = {
          ...existing,
          name: merged.name?.trim() || existing.name,
          role: merged.role?.trim() || existing.role,
          degree: merged.degree?.trim() || existing.degree,
          gender: merged.gender || existing.gender,
          image: merged.image !== undefined ? merged.image : existing.image,
          phone: merged.phone !== undefined ? merged.phone : existing.phone,
          email: merged.email !== undefined ? merged.email : existing.email,
          bio: merged.bio !== undefined ? merged.bio : existing.bio,
          expertise: merged.expertise !== undefined ? merged.expertise : existing.expertise,
          experienceYears:
            merged.experienceYears !== undefined
              ? merged.experienceYears
              : existing.experienceYears,
          languages: merged.languages !== undefined ? merged.languages : existing.languages,
          teachingMode:
            merged.teachingMode !== undefined ? merged.teachingMode : existing.teachingMode,
          availability:
            merged.availability !== undefined ? merged.availability : existing.availability,
          showPhonePublicly:
            merged.showPhonePublicly !== undefined
              ? Boolean(merged.showPhonePublicly)
              : Boolean(existing.showPhonePublicly),
          showEmailPublicly:
            merged.showEmailPublicly !== undefined
              ? Boolean(merged.showEmailPublicly)
              : Boolean(existing.showEmailPublicly),
          cvImages:
            merged.cvImages !== undefined ? merged.cvImages : existing.cvImages ?? null,
          introVideoUrl:
            merged.introVideoUrl !== undefined
              ? merged.introVideoUrl
              : existing.introVideoUrl ?? null,
          curricula:
            merged.curricula !== undefined ? merged.curricula : existing.curricula ?? null,
          teachingHighlights:
            merged.teachingHighlights !== undefined
              ? merged.teachingHighlights
              : existing.teachingHighlights ?? null,
          education:
            merged.education !== undefined ? merged.education : existing.education ?? null,
          customHighlights:
            merged.customHighlights !== undefined
              ? merged.customHighlights
              : existing.customHighlights ?? null,
          socialLinks:
            merged.socialLinks !== undefined
              ? merged.socialLinks
              : existing.socialLinks ?? null,
          group: body.group ?? existing.group,
          link: body.link?.trim() || existing.link || "https://wa.me/923310207775",
          accountEmail:
            body.accountEmail !== undefined
              ? body.accountEmail?.trim().toLowerCase() || null
              : existing.accountEmail ?? submission.submitterEmail ?? null,
          autoApproveEdits:
            body.autoApproveEdits !== undefined
              ? Boolean(body.autoApproveEdits)
              : Boolean(existing.autoApproveEdits),
          isDraft: false,
          isArchived: false,
        };
        await upsertTutor(updatedMember, admin.email);
        appliedTutorId = updatedMember.id;
      } else {
        const created = await createTutor(
          {
            name: merged.name.trim(),
            role: merged.role.trim(),
            degree: merged.degree.trim(),
            gender: merged.gender || "female",
            image: merged.image ?? null,
            phone: merged.phone ?? null,
            email: merged.email ?? null,
            bio: merged.bio ?? null,
            expertise: merged.expertise ?? null,
            experienceYears: merged.experienceYears ?? null,
            languages: merged.languages ?? null,
            teachingMode: merged.teachingMode ?? "Online",
            availability: merged.availability ?? null,
            showPhonePublicly: Boolean(merged.showPhonePublicly),
            showEmailPublicly: Boolean(merged.showEmailPublicly),
            cvImages: merged.cvImages ?? null,
            introVideoUrl: merged.introVideoUrl ?? null,
            curricula: merged.curricula ?? null,
            teachingHighlights: merged.teachingHighlights ?? null,
            education: merged.education ?? null,
            customHighlights: merged.customHighlights ?? null,
            socialLinks: merged.socialLinks ?? null,
            contactPreference: "admin-desk",
            group: body.group ?? "general-faculty",
            link: body.link?.trim() || "https://wa.me/923310207775",
            isArchived: false,
          },
          admin.email
        );
        appliedTutorId = created.id;
      }
    } else {
      const created = await createTutor(
        {
          name: merged.name.trim(),
          role: merged.role.trim(),
          degree: merged.degree.trim(),
          gender: merged.gender || "female",
          image: merged.image ?? null,
          phone: merged.phone ?? null,
          email: merged.email ?? null,
          bio: merged.bio ?? null,
          expertise: merged.expertise ?? null,
          experienceYears: merged.experienceYears ?? null,
          languages: merged.languages ?? null,
          teachingMode: merged.teachingMode ?? "Online",
          availability: merged.availability ?? null,
          showPhonePublicly: Boolean(merged.showPhonePublicly),
          showEmailPublicly: Boolean(merged.showEmailPublicly),
          cvImages: merged.cvImages ?? null,
          introVideoUrl: merged.introVideoUrl ?? null,
          curricula: merged.curricula ?? null,
          teachingHighlights: merged.teachingHighlights ?? null,
          education: merged.education ?? null,
          customHighlights: merged.customHighlights ?? null,
          socialLinks: merged.socialLinks ?? null,
          contactPreference: "admin-desk",
          group: body.group ?? "general-faculty",
          link: body.link?.trim() || "https://wa.me/923310207775",
          accountEmail:
            body.accountEmail !== undefined
              ? body.accountEmail?.trim().toLowerCase() || null
              : submission.submitterEmail ?? null,
          autoApproveEdits: Boolean(body.autoApproveEdits),
          isArchived: false,
        },
        admin.email
      );
      appliedTutorId = created.id;
    }

    await updateTutorSubmissionStatus(id, "approved", admin.email);
    return NextResponse.json({ ok: true, status: "approved", tutorId: appliedTutorId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized or failed." },
      { status: 401 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin(request);
    const { id } = (await request.json()) as { id?: string };
    if (!id?.trim()) {
      return NextResponse.json({ error: "Submission id is required." }, { status: 400 });
    }

    const submission = await getTutorSubmissionById(id.trim());
    if (
      submission &&
      submission.status !== "approved" &&
      submission.proposed.imagePublicId
    ) {
      try {
        await destroyCloudinaryAsset(submission.proposed.imagePublicId, "photo");
      } catch {
        // Best-effort cleanup
      }
    }

    await deleteTutorSubmission(id.trim());
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized or failed." },
      { status: 401 }
    );
  }
}
