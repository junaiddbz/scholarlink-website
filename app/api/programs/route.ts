import { NextRequest, NextResponse } from "next/server";
import { readPrograms } from "@/lib/catalog-store";

const PUBLIC_CACHE_HEADER =
  "public, max-age=30, s-maxage=60, stale-while-revalidate=300";

export async function GET(request: NextRequest) {
  try {
    const includeArchived =
      request.nextUrl.searchParams.get("includeArchived") === "1";
    const programs = await readPrograms(includeArchived);
    return NextResponse.json(
      { data: programs },
      {
        headers: {
          "Cache-Control": includeArchived ? "no-store" : PUBLIC_CACHE_HEADER,
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to read programs.",
      },
      { status: 500 }
    );
  }
}
