import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  deleteTutorRequest,
  listTutorRequests,
  updateTutorRequest,
} from "@/lib/catalog-store";
import type { TutorRequestStatus } from "@/lib/tutor-request";

const VALID_STATUSES = new Set<TutorRequestStatus>([
  "new",
  "contacted",
  "scheduled",
  "enrolled",
  "archived",
]);

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const data = await listTutorRequests();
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
      status?: TutorRequestStatus;
      adminNotes?: string | null;
    };

    const id = body.id?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Request id is required." },
        { status: 400 }
      );
    }

    const patch: Partial<{ status: TutorRequestStatus; adminNotes: string | null }> = {};
    if (body.status) {
      if (!VALID_STATUSES.has(body.status)) {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      patch.status = body.status;
    }
    if (body.adminNotes !== undefined) {
      patch.adminNotes =
        typeof body.adminNotes === "string"
          ? body.adminNotes.trim().slice(0, 600) || null
          : null;
    }

    await updateTutorRequest(id, patch, admin.email);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update request." },
      { status: 401 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = (await request.json()) as { id?: string };
    const id = body.id?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Request id is required." },
        { status: 400 }
      );
    }
    await deleteTutorRequest(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete request." },
      { status: 401 }
    );
  }
}
