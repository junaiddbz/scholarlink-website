import { NextRequest, NextResponse } from "next/server";
import { verifyGoogleUserToken } from "@/lib/admin-auth";
import { guardPublicMutation } from "@/lib/rate-limit";
import { getTutorHiringConfig } from "@/lib/catalog-store";
import {
  createSignedTutorCvUpload,
  isCloudinaryConfigured,
  MAX_PDF_BYTES,
  MAX_PHOTO_BYTES,
  TUTOR_CV_UPLOAD_FOLDER,
} from "@/lib/cloudinary";

const ALLOWED_DOC_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export async function POST(request: NextRequest) {
  const blocked = guardPublicMutation(request, {
    key: "tutor-application-cv-upload",
    limit: 12,
    windowMs: 15 * 60 * 1000,
  });
  if (blocked) {
    return blocked;
  }

  try {
    await verifyGoogleUserToken(request);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized." },
      { status: 401 }
    );
  }

  try {
    const hiringConfig = await getTutorHiringConfig().catch(() => ({
      isHiring: true,
    }));
    if (!hiringConfig.isHiring) {
      return NextResponse.json(
        { error: "Tutor applications are currently paused." },
        { status: 403 }
      );
    }

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        {
          error:
            "Direct CV file uploads are temporarily unavailable. Please paste a Google Drive or LinkedIn CV link instead.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      mimeType?: string;
      fileName?: string;
      fileSize?: number;
    };

    const mimeType = (body.mimeType ?? "").toLowerCase().trim();
    const fileName = (body.fileName ?? "").toLowerCase().trim();

    const isImage =
      ALLOWED_IMAGE_MIME.has(mimeType) ||
      /\.(jpe?g|png|webp)$/i.test(fileName);
    const isDoc =
      ALLOWED_DOC_MIME.has(mimeType) ||
      /\.(pdf|docx?)$/i.test(fileName);

    if (!isDoc && !isImage) {
      return NextResponse.json(
        { error: "Please upload a PDF, Word (.doc/.docx), or JPG/PNG CV document." },
        { status: 400 }
      );
    }

    const resourceType: "raw" | "image" = isImage ? "image" : "raw";
    const maxBytes = resourceType === "raw" ? MAX_PDF_BYTES : MAX_PHOTO_BYTES;

    if (typeof body.fileSize === "number" && body.fileSize > maxBytes) {
      return NextResponse.json(
        {
          error:
            resourceType === "raw"
              ? "CV document must be 10 MB or smaller."
              : "CV image must be 5 MB or smaller.",
        },
        { status: 400 }
      );
    }

    const signed = createSignedTutorCvUpload(resourceType, TUTOR_CV_UPLOAD_FOLDER);
    return NextResponse.json({ ok: true, data: signed });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to prepare CV upload." },
      { status: 500 }
    );
  }
}
