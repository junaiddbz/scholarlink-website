import { NextRequest, NextResponse } from "next/server";
import {
  bulkUpdatePrograms,
  createProgram,
  deleteProgram,
  readProgramById,
  reorderPrograms,
  setProgramArchived,
  setProgramDraft,
  upsertProgram,
} from "@/lib/catalog-store";
import { requireAdmin } from "@/lib/admin-auth";
import {
  destroyCloudinaryRawAsset,
  isAllowedCoursePlanUrl,
} from "@/lib/cloudinary";
import {
  buildDefaultProgramWhatsappLink,
  sanitizeCardPreviewSpecs,
  sanitizeProgramCustomFields,
  sanitizeStringList,
  type Program,
} from "@/lib/programs";

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const payload = (await request.json()) as Partial<Program>;
    const isDraft = Boolean(payload.isDraft);

    if (isDraft) {
      if (!payload.title?.trim()) {
        return NextResponse.json(
          { error: "Program title is required to save a draft." },
          { status: 400 }
        );
      }
    } else if (
      !payload.title?.trim() ||
      !payload.category?.trim() ||
      !payload.subcategory?.trim() ||
      !payload.icon ||
      !payload.description?.trim() ||
      !payload.level?.trim() ||
      !payload.link?.trim()
    ) {
      return NextResponse.json({ error: "Invalid program payload." }, { status: 400 });
    }

    const planPdfUrl = payload.planPdfUrl?.trim() || undefined;
    if (planPdfUrl && !isAllowedCoursePlanUrl(planPdfUrl)) {
      return NextResponse.json(
        { error: "Program PDF plan URL must be a valid HTTPS link or local /assets/ path." },
        { status: 400 }
      );
    }

    const planPdfPublicId = planPdfUrl
      ? payload.planPdfPublicId?.trim() || undefined
      : undefined;
    const planPdfName = planPdfUrl ? payload.planPdfName?.trim() || undefined : undefined;
    const planPdfLabel = planPdfUrl ? payload.planPdfLabel?.trim() || undefined : undefined;
    const planPdfSizeBytes =
      planPdfUrl &&
      typeof payload.planPdfSizeBytes === "number" &&
      payload.planPdfSizeBytes > 0
        ? Math.round(payload.planPdfSizeBytes)
        : undefined;

    const cleanTutorIds = Array.isArray(payload.tutorIds)
      ? Array.from(
          new Set(
            payload.tutorIds
              .map((id) => (typeof id === "string" ? id.trim() : ""))
              .filter((id) => id.length > 0 && id.length <= 120)
          )
        ).slice(0, 12)
      : [];

    const programType =
      payload.programType === "tutoring" || payload.programType === "course"
        ? payload.programType
        : undefined;
    const curricula = sanitizeStringList(payload.curricula, 10, 60);

    const normalizedPayload: Omit<Program, "id"> = {
      title: payload.title!.trim(),
      description: payload.description?.trim() ?? "",
      level: payload.level?.trim() || "All Levels",
      category: payload.category?.trim() || "academic",
      subcategory: payload.subcategory?.trim() || "General",
      programType,
      curricula,
      icon: payload.icon ?? "book",
      link: payload.link?.trim() || buildDefaultProgramWhatsappLink(),
      duration: payload.duration?.trim() || undefined,
      prerequisites: payload.prerequisites?.trim() || undefined,
      classFormat: payload.classFormat?.trim() || undefined,
      targetAudience: payload.targetAudience?.trim() || undefined,
      customFields: sanitizeProgramCustomFields(payload.customFields),
      cardPreviewSpecs: sanitizeCardPreviewSpecs(payload.cardPreviewSpecs),
      highlights: sanitizeStringList(payload.highlights, 6, 180),
      tutorIds: cleanTutorIds.length > 0 ? cleanTutorIds : undefined,
      sortOrder:
        typeof payload.sortOrder === "number" && Number.isFinite(payload.sortOrder)
          ? payload.sortOrder
          : undefined,
      planPdfUrl,
      planPdfPublicId,
      planPdfName,
      planPdfSizeBytes,
      planPdfLabel,
      isDraft,
      isArchived: isDraft ? false : (payload.isArchived ?? false),
    };

    const existingId = payload.id?.trim();
    if (existingId) {
      const previous = await readProgramById(existingId);
      await upsertProgram(
        {
          ...normalizedPayload,
          id: existingId,
        },
        admin.email
      );

      if (
        previous?.planPdfPublicId &&
        previous.planPdfPublicId !== planPdfPublicId
      ) {
        void destroyCloudinaryRawAsset(previous.planPdfPublicId);
      }

      return NextResponse.json({ ok: true, id: existingId });
    }

    const created = await createProgram(normalizedPayload, admin.email);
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
      id?: string;
      ids?: string[];
      orderedIds?: string[];
      category?: string;
      isArchived?: boolean;
      isDraft?: boolean;
    };

    if (Array.isArray(body.orderedIds) && body.orderedIds.length > 0) {
      await reorderPrograms(body.orderedIds, admin.email);
      return NextResponse.json({ ok: true });
    }

    if (Array.isArray(body.ids) && body.ids.length > 0) {
      if (
        body.category === undefined &&
        body.isArchived === undefined &&
        body.isDraft === undefined
      ) {
        return NextResponse.json(
          { error: "Provide category, isDraft, or isArchived for bulk update." },
          { status: 400 }
        );
      }
      await bulkUpdatePrograms(
        {
          ids: body.ids,
          category: body.category,
          isArchived: body.isArchived,
          isDraft: body.isDraft,
        },
        admin.email
      );
      return NextResponse.json({ ok: true });
    }

    if (!body.id) {
      return NextResponse.json({ error: "Program id is required." }, { status: 400 });
    }

    if (typeof body.category === "string" && body.category.trim()) {
      await bulkUpdatePrograms(
        {
          ids: [body.id],
          category: body.category.trim(),
          ...(typeof body.isArchived === "boolean" ? { isArchived: body.isArchived } : {}),
          ...(typeof body.isDraft === "boolean" ? { isDraft: body.isDraft } : {}),
        },
        admin.email
      );
      return NextResponse.json({ ok: true });
    }

    if (typeof body.isDraft === "boolean") {
      await setProgramDraft(body.id, body.isDraft, admin.email);
      return NextResponse.json({ ok: true });
    }

    await setProgramArchived(body.id, body.isArchived ?? true, admin.email);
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
      return NextResponse.json({ error: "Program id is required." }, { status: 400 });
    }

    const previous = await readProgramById(id);
    await deleteProgram(id);

    if (previous?.planPdfPublicId) {
      void destroyCloudinaryRawAsset(previous.planPdfPublicId);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized or failed." },
      { status: 401 }
    );
  }
}
