import { NextRequest, NextResponse } from "next/server";
import { verifyGoogleUserToken } from "@/lib/admin-auth";
import { guardPublicMutation } from "@/lib/rate-limit";
import { findTutorByAccountEmail } from "@/lib/catalog-store";
import {
  createSignedReviewUpload,
  isCloudinaryConfigured,
  TUTOR_UPLOAD_FOLDER,
} from "@/lib/cloudinary";

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  const blocked = guardPublicMutation(request, {
    key: "tutor-portal-sign-upload",
    limit: 15,
    windowMs: 10 * 60 * 1000,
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
        { error: "Only registered Scholarlink tutors can upload profile photos." },
        { status: 403 }
      );
    }

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "Photo uploads are currently unavailable. Please contact Admin." },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      mimeType?: string;
      fileSize?: number;
    };

    const mimeType = (body.mimeType ?? "").toLowerCase();
    if (mimeType && !ALLOWED_IMAGE_MIME.has(mimeType)) {
      return NextResponse.json(
        { error: "Please upload a JPG, PNG, or WebP photo." },
        { status: 400 }
      );
    }

    if (typeof body.fileSize === "number" && body.fileSize > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Photo must be under 5 MB." },
        { status: 400 }
      );
    }

    const signed = createSignedReviewUpload("image", TUTOR_UPLOAD_FOLDER);
    return NextResponse.json(signed);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to prepare upload." },
      { status: 500 }
    );
  }
}
