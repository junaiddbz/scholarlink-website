import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  createTutor,
  deleteTutorApplication,
  getTutorApplicationById,
  listTutorApplications,
  updateTutorApplication,
} from "@/lib/catalog-store";
import { destroyCloudinaryAsset, destroyCloudinaryRawAsset } from "@/lib/cloudinary";
import type { TutorApplicationStatus, TutorGroup } from "@/lib/tutors";

const VALID_STATUSES = new Set<TutorApplicationStatus>([
  "new",
  "shortlisted",
  "interviewed",
  "hired",
  "rejected",
]);

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const data = await listTutorApplications();
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const body = (await request.json()) as {
      id?: string;
      status?: TutorApplicationStatus;
      adminNotes?: string | null;
    };

    const id = body.id?.trim();
    if (!id) {
      return NextResponse.json({ error: "Application id is required." }, { status: 400 });
    }

    const patch: {
      status?: TutorApplicationStatus;
      adminNotes?: string | null;
    } = {};

    if (body.status !== undefined) {
      if (!VALID_STATUSES.has(body.status)) {
        return NextResponse.json({ error: "Invalid application status." }, { status: 400 });
      }
      patch.status = body.status;
    }

    if (body.adminNotes !== undefined) {
      patch.adminNotes =
        typeof body.adminNotes === "string" && body.adminNotes.trim()
          ? body.adminNotes.trim().slice(0, 600)
          : null;
    }

    await updateTutorApplication(id, patch, admin.email);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized or failed." },
      { status: 401 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const body = (await request.json()) as {
      id?: string;
      action?: "onboard";
      role?: string;
      group?: TutorGroup;
    };

    const id = body.id?.trim();
    if (!id || body.action !== "onboard") {
      return NextResponse.json(
        { error: "Application id and action='onboard' are required." },
        { status: 400 }
      );
    }

    const app = await getTutorApplicationById(id);
    if (!app) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    const primarySubject = app.subjects?.[0] || "Subject";
    const resolvedRole = body.role?.trim() || `${primarySubject} Tutor`;

    const createdTutor = await createTutor(
      {
        name: app.fullName.trim(),
        role: resolvedRole,
        degree: app.degree.trim(),
        gender: app.gender || "female",
        image: null,
        phone: null,
        email: null,
        bio: app.bio.trim(),
        expertise: app.subjects?.length ? app.subjects : null,
        experienceYears: app.experienceYears ?? null,
        languages: app.languages?.length ? app.languages : ["English"],
        teachingMode: "Online",
        availability: app.availability ?? null,
        contactPreference: "admin-desk",
        link: "https://wa.me/923310207775",
        group: body.group === "academy-head" ? "academy-head" : "general-faculty",
        isArchived: false,
        accountEmail: app.googleEmail.trim().toLowerCase(),
        autoApproveEdits: false,
      },
      admin.email
    );

    await updateTutorApplication(
      id,
      {
        status: "hired",
        onboardedTutorId: createdTutor.id,
      },
      admin.email
    );

    return NextResponse.json({
      ok: true,
      tutorId: createdTutor.id,
      tutor: createdTutor,
    });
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
      return NextResponse.json({ error: "Application id is required." }, { status: 400 });
    }
    const existing = await getTutorApplicationById(id.trim());
    if (existing?.resumePublicId) {
      if (existing.resumeResourceType === "image") {
        await destroyCloudinaryAsset(existing.resumePublicId, "photo").catch(() => {});
      } else {
        await destroyCloudinaryRawAsset(existing.resumePublicId).catch(() => {});
      }
    }
    await deleteTutorApplication(id.trim());
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized or failed." },
      { status: 401 }
    );
  }
}
