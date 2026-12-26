import { NextRequest, NextResponse } from "next/server";
import { getReviewInviteByToken } from "@/lib/catalog-store";

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token")?.trim() ?? "";
    if (!token) {
      return NextResponse.json({ valid: false, reason: "missing" });
    }

    const invite = await getReviewInviteByToken(token);
    if (!invite) {
      return NextResponse.json({ valid: false, reason: "not_found" });
    }

    if (invite.usedAt) {
      return NextResponse.json({ valid: false, reason: "used" });
    }

    const expiresMs = Date.parse(invite.expiresAt);
    if (!Number.isNaN(expiresMs) && Date.now() > expiresMs) {
      return NextResponse.json({ valid: false, reason: "expired" });
    }

    // Return only public prefill fields (never expose internal admin notes)
    return NextResponse.json({
      valid: true,
      data: {
        courseId: invite.courseId ?? null,
        courseTitle: invite.courseTitle ?? null,
        teacherId: invite.teacherId ?? null,
        teacherName: invite.teacherName ?? null,
        expectedRole: invite.expectedRole ?? null,
      },
    });
  } catch {
    return NextResponse.json({ valid: false, reason: "error" }, { status: 500 });
  }
}
