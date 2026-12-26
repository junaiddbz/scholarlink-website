import { NextResponse } from "next/server";
import { readAnnouncements } from "@/lib/catalog-store";

const PUBLIC_CACHE_HEADER =
  "public, max-age=30, s-maxage=60, stale-while-revalidate=300";

export async function GET() {
  try {
    const announcements = await readAnnouncements(false);
    return NextResponse.json(
      { data: announcements },
      { headers: { "Cache-Control": PUBLIC_CACHE_HEADER } }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to read announcements." },
      { status: 500 }
    );
  }
}
