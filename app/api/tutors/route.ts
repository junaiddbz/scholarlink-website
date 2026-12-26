import { NextRequest, NextResponse } from "next/server";
import { readTutors } from "@/lib/catalog-store";
import { stripPrivateTutorFields } from "@/lib/tutors";

const PUBLIC_CACHE_HEADER =
  "public, max-age=30, s-maxage=60, stale-while-revalidate=300";

export async function GET(request: NextRequest) {
  try {
    const includeArchived = request.nextUrl.searchParams.get("includeArchived") === "1";
    const tutors = await readTutors(includeArchived);
    return NextResponse.json(
      { data: tutors.map(stripPrivateTutorFields) },
      {
        headers: {
          "Cache-Control": includeArchived ? "no-store" : PUBLIC_CACHE_HEADER,
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to read tutors." },
      { status: 500 }
    );
  }
}
