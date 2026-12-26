import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  COURSE_PLAN_UPLOAD_FOLDER,
  createSignedCoursePlanUpload,
  createSignedReviewUpload,
  isCloudinaryConfigured,
  TUTOR_UPLOAD_FOLDER,
} from "@/lib/cloudinary";

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "Cloudinary is not configured in environment variables." },
        { status: 503 }
      );
    }

    let kind: string = "tutor-photo";
    try {
      const text = await request.text();
      if (text.trim()) {
        const parsed = JSON.parse(text) as { kind?: string };
        if (parsed?.kind) {
          kind = parsed.kind;
        }
      }
    } catch {
      // Empty body defaults to tutor-photo
    }

    if (kind === "course-plan") {
      const signed = createSignedCoursePlanUpload(COURSE_PLAN_UPLOAD_FOLDER);
      return NextResponse.json({ ok: true, data: signed });
    }

    const signed = createSignedReviewUpload("image", TUTOR_UPLOAD_FOLDER);
    return NextResponse.json({ ok: true, data: signed });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }
}
