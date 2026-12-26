import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getTutorHiringConfig, upsertTutorHiringConfig } from "@/lib/catalog-store";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const data = await getTutorHiringConfig();
    return NextResponse.json({ data });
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
    const body = (await request.json()) as {
      isHiring?: boolean;
      headline?: string;
      prioritySubjects?: string[];
    };

    const data = await upsertTutorHiringConfig(
      {
        isHiring: Boolean(body.isHiring),
        headline: typeof body.headline === "string" ? body.headline : "",
        prioritySubjects: Array.isArray(body.prioritySubjects) ? body.prioritySubjects : [],
      },
      admin.email
    );

    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unauthorized or failed." },
      { status: 401 }
    );
  }
}
