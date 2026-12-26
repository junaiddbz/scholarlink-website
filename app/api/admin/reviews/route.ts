import { NextRequest, NextResponse } from "next/server";
import {
  createReview,
  deleteReview,
  getReviewById,
  readReviews,
  upsertReview,
} from "@/lib/catalog-store";
import { requireAdmin } from "@/lib/admin-auth";
import { destroyCloudinaryAsset } from "@/lib/cloudinary";
import type { ReviewItem } from "@/lib/reviews";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const reviews = await readReviews(true);
    return NextResponse.json({ data: reviews });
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
    const payload = (await request.json()) as Partial<ReviewItem>;

    if (
      !payload.authorName ||
      !payload.authorRole ||
      !payload.program ||
      !payload.content ||
      !payload.rating ||
      !payload.source ||
      !payload.mediaType
    ) {
      return NextResponse.json({ error: "Invalid review payload." }, { status: 400 });
    }

    const normalizedPayload: Omit<ReviewItem, "id"> = {
      authorName: payload.authorName.trim(),
      authorRole: payload.authorRole.trim(),
      location: payload.location?.trim() || null,
      program: payload.program.trim(),
      courseId: payload.courseId ?? null,
      courseTitle: payload.courseTitle ?? null,
      teacherId: payload.teacherId ?? null,
      teacherName: payload.teacherName ?? null,
      content: payload.content.trim(),
      rating: payload.rating,
      teacherRating: payload.teacherRating ?? null,
      source: payload.source,
      mediaType: payload.mediaType,
      mediaUrl: payload.mediaUrl?.trim() || null,
      ...(payload.mediaStoragePath !== undefined
        ? { mediaStoragePath: payload.mediaStoragePath }
        : {}),
      ...(payload.isVerifiedGoogle !== undefined
        ? { isVerifiedGoogle: payload.isVerifiedGoogle }
        : {}),
      ...(payload.isInvitedFamily !== undefined
        ? { isInvitedFamily: payload.isInvitedFamily }
        : {}),
      ...(payload.showEmailPublicly !== undefined
        ? { showEmailPublicly: payload.showEmailPublicly }
        : {}),
      ...(payload.publicEmail !== undefined
        ? { publicEmail: payload.publicEmail }
        : {}),
      isPublished: payload.isPublished ?? true,
      isFeatured: payload.isFeatured ?? false,
    };

    if (payload.id?.trim()) {
      await upsertReview(
        {
          ...normalizedPayload,
          id: payload.id.trim(),
        },
        admin.email
      );
      return NextResponse.json({ ok: true, id: payload.id.trim() });
    }

    const created = await createReview(normalizedPayload, admin.email);
    return NextResponse.json({ ok: true, id: created.id });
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
      return NextResponse.json({ error: "Review id is required." }, { status: 400 });
    }

    const existing = await getReviewById(id);
    if (existing?.mediaStoragePath && existing.mediaType !== "none") {
      await destroyCloudinaryAsset(existing.mediaStoragePath, existing.mediaType);
    }

    await deleteReview(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized or failed." },
      { status: 401 }
    );
  }
}
