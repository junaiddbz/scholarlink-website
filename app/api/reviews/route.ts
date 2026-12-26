import { NextRequest, NextResponse } from "next/server";
import { readReviews } from "@/lib/catalog-store";
import { requireAdmin } from "@/lib/admin-auth";
import { stripPrivateReviewFields } from "@/lib/reviews";

const PUBLIC_CACHE_HEADER =
  "public, max-age=30, s-maxage=60, stale-while-revalidate=300";

export async function GET(request: NextRequest) {
  try {
    const includeUnpublished = request.nextUrl.searchParams.get("includeUnpublished") === "1";

    if (includeUnpublished) {
      await requireAdmin(request);
      const allReviews = await readReviews(true);
      return NextResponse.json(
        { data: allReviews },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const publishedReviews = await readReviews(false);
    return NextResponse.json(
      { data: publishedReviews.map(stripPrivateReviewFields) },
      { headers: { "Cache-Control": PUBLIC_CACHE_HEADER } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to read reviews.";
    const status = message.toLowerCase().includes("token") || message.toLowerCase().includes("allowed") || message.toLowerCase().includes("admin")
      ? 401
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
