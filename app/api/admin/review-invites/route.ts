import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  createReviewInvite,
  deleteReviewInvite,
  listReviewInvites,
} from "@/lib/catalog-store";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const invites = await listReviewInvites(25);
    return NextResponse.json({ data: invites });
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
    const body = (await request.json().catch(() => ({}))) as {
      note?: string;
      courseId?: string | null;
      courseTitle?: string | null;
      teacherId?: string | null;
      teacherName?: string | null;
      expectedRole?: "Parent" | "Student" | null;
      expiresInDays?: number;
    };

    const expectedRole =
      body.expectedRole === "Parent" || body.expectedRole === "Student"
        ? body.expectedRole
        : null;

    const invite = await createReviewInvite(
      {
        note: body.note ?? null,
        courseId: body.courseId ?? null,
        courseTitle: body.courseTitle ?? null,
        teacherId: body.teacherId ?? null,
        teacherName: body.teacherName ?? null,
        expectedRole,
        expiresInDays: typeof body.expiresInDays === "number" ? body.expiresInDays : 14,
      },
      admin.email
    );

    return NextResponse.json(
      {
        ok: true,
        invite,
        path: `/leave-review?invite=${encodeURIComponent(invite.token)}`,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create invite." },
      { status: 401 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin(request);
    const { token } = (await request.json()) as { token?: string };
    if (!token?.trim()) {
      return NextResponse.json({ error: "Invite token is required." }, { status: 400 });
    }
    await deleteReviewInvite(token.trim());
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to revoke invite." },
      { status: 401 }
    );
  }
}
