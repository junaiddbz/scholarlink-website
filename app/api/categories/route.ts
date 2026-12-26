import { NextRequest, NextResponse } from "next/server";
import { readCategories } from "@/lib/catalog-store";

const PUBLIC_CACHE_HEADER =
  "public, max-age=30, s-maxage=60, stale-while-revalidate=300";

export async function GET(request: NextRequest) {
  try {
    const includeArchived = request.nextUrl.searchParams.get("includeArchived") === "1";
    const categories = await readCategories(includeArchived);
    return NextResponse.json(
      { data: categories },
      {
        headers: {
          "Cache-Control": includeArchived ? "no-store" : PUBLIC_CACHE_HEADER,
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to read categories." },
      { status: 500 }
    );
  }
}
