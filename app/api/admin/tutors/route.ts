import { NextRequest, NextResponse } from "next/server";
import {
  createTutor,
  deleteTutor,
  readTutors,
  reorderTutors,
  setTutorArchived,
  setTutorDraft,
  upsertTutor,
} from "@/lib/catalog-store";
import { requireAdmin } from "@/lib/admin-auth";
import {
  getYouTubeEmbedUrl,
  normalizeTutorCustomHighlights,
  normalizeTutorCvImages,
  normalizeTutorEducation,
  normalizeTutorSocialLinks,
  type TutorMember,
} from "@/lib/tutors";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const tutors = await readTutors(true);
    return NextResponse.json({ data: tutors });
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
    const payload = (await request.json()) as Partial<TutorMember>;

    const normalizedAccountEmail =
      typeof payload.accountEmail === "string" && payload.accountEmail.trim()
        ? payload.accountEmail.trim().toLowerCase()
        : null;

    if (
      normalizedAccountEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedAccountEmail)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid Google email address." },
        { status: 400 }
      );
    }

    const trimmedName = typeof payload.name === "string" ? payload.name.trim() : "";
    const trimmedRole = typeof payload.role === "string" ? payload.role.trim() : "";
    const isEmailOnlyInvite =
      !payload.id?.trim() && Boolean(normalizedAccountEmail) && (!trimmedName || !trimmedRole);

    // Email-only invites automatically start as drafts until the tutor completes their profile
    const isDraft = isEmailOnlyInvite ? true : Boolean(payload.isDraft);

    if (!isEmailOnlyInvite) {
      if (isDraft) {
        if (!trimmedName && !normalizedAccountEmail) {
          return NextResponse.json(
            { error: "Enter a tutor Google email or name to save." },
            { status: 400 }
          );
        }
      } else if (!trimmedName || !trimmedRole) {
        return NextResponse.json(
          { error: "Full name and role are required to publish directly." },
          { status: 400 }
        );
      }
    }

    // Prevent duplicate Google account emails across non-archived tutor profiles
    if (normalizedAccountEmail) {
      const existingTutors = await readTutors(true);
      const duplicate = existingTutors.find(
        (t) =>
          t.isArchived !== true &&
          t.id !== payload.id?.trim() &&
          (t.accountEmail ?? "").trim().toLowerCase() === normalizedAccountEmail
      );
      if (duplicate) {
        return NextResponse.json(
          {
            error: `This Google email is already registered to ${duplicate.name || duplicate.accountEmail}.`,
          },
          { status: 409 }
        );
      }
    }

    const rawVideo =
      typeof payload.introVideoUrl === "string" && payload.introVideoUrl.trim()
        ? payload.introVideoUrl.trim().slice(0, 300)
        : null;
    if (rawVideo && !getYouTubeEmbedUrl(rawVideo)) {
      return NextResponse.json(
        { error: "Intro video must be a valid YouTube or YouTube Shorts link." },
        { status: 400 }
      );
    }

    const normalizedPayload = {
      name: trimmedName || null,
      role: trimmedRole || null,
      degree: payload.degree ?? null,
      image: payload.image ?? null,
      phone: payload.phone ?? null,
      email: payload.email ?? null,
      bio: payload.bio ?? null,
      expertise: payload.expertise ?? null,
      experienceYears: payload.experienceYears ?? null,
      languages: payload.languages ?? null,
      teachingMode: payload.teachingMode ?? null,
      availability: payload.availability ?? null,
      contactPreference: payload.contactPreference ?? null,
      showPhonePublicly: Boolean(payload.showPhonePublicly),
      showEmailPublicly: Boolean(payload.showEmailPublicly),
      cvImages: normalizeTutorCvImages(payload.cvImages),
      introVideoUrl: rawVideo,
      curricula: Array.isArray(payload.curricula)
        ? payload.curricula.map((c) => String(c).trim()).filter(Boolean).slice(0, 10)
        : null,
      teachingHighlights: Array.isArray(payload.teachingHighlights)
        ? payload.teachingHighlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 5)
        : null,
      education: normalizeTutorEducation(payload.education),
      customHighlights: normalizeTutorCustomHighlights(payload.customHighlights),
      socialLinks: normalizeTutorSocialLinks(payload.socialLinks),
      group: payload.group ?? "general-faculty",
      gender: payload.gender ?? "female",
      link: payload.link?.trim() || "https://wa.me/923310207775",
      ...(typeof payload.sortOrder === "number" && Number.isFinite(payload.sortOrder)
        ? { sortOrder: payload.sortOrder }
        : {}),
      isDraft,
      isArchived: isDraft ? false : (payload.isArchived ?? false),
      accountEmail: normalizedAccountEmail,
      autoApproveEdits:
        payload.autoApproveEdits !== undefined
          ? Boolean(payload.autoApproveEdits)
          : isEmailOnlyInvite,
    };

    if (payload.id?.trim()) {
      await upsertTutor(
        {
          ...(normalizedPayload as Omit<TutorMember, "id">),
          id: payload.id.trim(),
        },
        admin.email
      );
      return NextResponse.json({ ok: true, id: payload.id.trim() });
    }

    const created = await createTutor(normalizedPayload as Omit<TutorMember, "id">, admin.email);
    return NextResponse.json({ ok: true, id: created.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized or failed." },
      { status: 401 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const body = (await request.json()) as {
      action?: "reorder";
      orderedIds?: string[];
      id?: string;
      isArchived?: boolean;
      isDraft?: boolean;
    };

    if (body.action === "reorder") {
      if (!Array.isArray(body.orderedIds) || body.orderedIds.length === 0) {
        return NextResponse.json(
          { error: "orderedIds array is required to reorder tutors." },
          { status: 400 }
        );
      }
      await reorderTutors(body.orderedIds, admin.email);
      return NextResponse.json({ ok: true });
    }

    const { id, isArchived, isDraft } = body;

    if (!id) {
      return NextResponse.json({ error: "Tutor id is required." }, { status: 400 });
    }

    if (typeof isDraft === "boolean") {
      await setTutorDraft(id, isDraft, admin.email);
      return NextResponse.json({ ok: true });
    }

    await setTutorArchived(id, isArchived ?? true, admin.email);
    return NextResponse.json({ ok: true });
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

    if (!id) {
      return NextResponse.json({ error: "Tutor id is required." }, { status: 400 });
    }

    await deleteTutor(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized or failed." },
      { status: 401 }
    );
  }
}
