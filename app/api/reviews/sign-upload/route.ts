import { NextRequest, NextResponse } from "next/server";
import { verifyReviewerToken } from "@/lib/admin-auth";
import { guardPublicMutation } from "@/lib/rate-limit";
import {
  createSignedReviewUpload,
  isCloudinaryConfigured,
} from "@/lib/cloudinary";

export async function POST(request: NextRequest) {
  const blocked = guardPublicMutation(request, {
    key: "reviews-sign-upload",
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (blocked) {
    return blocked;
  }

  try {
    await verifyReviewerToken(request);

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        {
          error:
            "Photo and video uploads are not configured yet. You can still submit your written review or paste a YouTube link.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      resourceType?: string;
    };

    const resourceType = body.resourceType === "video" ? "video" : "image";
    const signed = createSignedReviewUpload(resourceType);

    return NextResponse.json({ ok: true, data: signed });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to authorize media upload.",
      },
      { status: 401 }
    );
  }
}
