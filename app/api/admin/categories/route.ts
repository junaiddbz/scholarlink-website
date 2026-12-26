import { NextRequest, NextResponse } from "next/server";
import {
  createCategory,
  deleteCategorySafely,
  reorderCategories,
  setCategoryArchived,
  setCategoryDraft,
  upsertCategory,
} from "@/lib/catalog-store";
import { requireAdmin } from "@/lib/admin-auth";
import { CATEGORY_THEMES } from "@/lib/program-themes";
import type { CategoryColorTheme, ProgramCategoryMeta } from "@/lib/programs";

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const payload = (await request.json()) as Partial<ProgramCategoryMeta>;
    const isDraft = Boolean(payload.isDraft);

    if (isDraft) {
      if (!payload.title?.trim()) {
        return NextResponse.json(
          { error: "Category title is required to save a draft." },
          { status: 400 }
        );
      }
    } else if (!payload.title?.trim() || !payload.description?.trim()) {
      return NextResponse.json({ error: "Invalid category payload." }, { status: 400 });
    }

    const colorTheme =
      payload.colorTheme && payload.colorTheme in CATEGORY_THEMES
        ? (payload.colorTheme as CategoryColorTheme)
        : undefined;

    const badgeClassName =
      (colorTheme ? CATEGORY_THEMES[colorTheme].badgeClassName : undefined) ??
      payload.badgeClassName?.trim() ??
      CATEGORY_THEMES.blue.badgeClassName;

    const programType =
      payload.programType === "tutoring" || payload.programType === "course"
        ? payload.programType
        : undefined;

    const normalizedPayload: Omit<ProgramCategoryMeta, "id"> = {
      title: payload.title!.trim(),
      description: payload.description?.trim() ?? "",
      badgeClassName,
      programType,
      icon: payload.icon,
      colorTheme,
      sortOrder:
        typeof payload.sortOrder === "number" && Number.isFinite(payload.sortOrder)
          ? payload.sortOrder
          : undefined,
      isDraft,
      isArchived: isDraft ? false : (payload.isArchived ?? false),
    };

    if (payload.id?.trim()) {
      await upsertCategory(
        {
          ...normalizedPayload,
          id: payload.id.trim(),
        },
        admin.email
      );
      return NextResponse.json({ ok: true, id: payload.id.trim() });
    }

    const created = await createCategory(normalizedPayload, admin.email);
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
      orderedIds?: string[];
      isArchived?: boolean;
      isDraft?: boolean;
      archiveCourses?: boolean;
      reassignToCategoryId?: string;
    };

    if (Array.isArray(body.orderedIds) && body.orderedIds.length > 0) {
      await reorderCategories(body.orderedIds, admin.email);
      return NextResponse.json({ ok: true });
    }

    if (!body.id) {
      return NextResponse.json({ error: "Category id is required." }, { status: 400 });
    }

    if (typeof body.isDraft === "boolean") {
      await setCategoryDraft(body.id, body.isDraft, admin.email);
      return NextResponse.json({ ok: true });
    }

    await setCategoryArchived(body.id, body.isArchived ?? true, admin.email, {
      archiveCourses: body.archiveCourses,
      reassignToCategoryId: body.reassignToCategoryId,
    });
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
    const admin = await requireAdmin(request);
    const { id, reassignToCategoryId, archiveCourses } = (await request.json()) as {
      id?: string;
      reassignToCategoryId?: string;
      archiveCourses?: boolean;
    };

    if (!id) {
      return NextResponse.json({ error: "Category id is required." }, { status: 400 });
    }

    const result = await deleteCategorySafely(
      id,
      { reassignToCategoryId, archiveCourses },
      admin.email
    );

    if (!result.ok) {
      return NextResponse.json(
        {
          error: `This category still contains ${result.courseCount} ${
            result.courseCount === 1 ? "course" : "courses"
          }. Reassign or archive them first.`,
          courseCount: result.courseCount,
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      reassignedCount: result.reassignedCount,
      archivedCount: result.archivedCount,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unauthorized or failed.";
    const status = message.toLowerCase().includes("target category") ? 400 : 401;
    return NextResponse.json({ error: message }, { status });
  }
}
