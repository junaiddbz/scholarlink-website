import { NextResponse } from "next/server";
import { getTutorHiringConfig } from "@/lib/catalog-store";
import { DEFAULT_TUTOR_HIRING_CONFIG } from "@/lib/tutors";

export async function GET() {
  try {
    const config = await getTutorHiringConfig();
    return NextResponse.json({ data: config });
  } catch {
    return NextResponse.json({ data: DEFAULT_TUTOR_HIRING_CONFIG });
  }
}
