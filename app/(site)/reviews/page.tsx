import type { Metadata } from "next";
import { ReviewsView } from "@/components/reviews/reviews-view";
import { JsonLd } from "@/components/layout/json-ld";
import { readReviews } from "@/lib/store/reviews";
import { REVIEWS, stripPrivateReviewFields } from "@/lib/reviews";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildReviewsJsonLd,
} from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Student & Parent Reviews",
  description:
    "Read verified 5-star reviews from families across the UK, GCC, Canada, and Pakistan for Scholarlink's online tutoring, IGCSE, IELTS, Quran, and AI courses.",
  path: "/reviews",
  keywords: [
    "Scholarlink reviews",
    "Scholarlink Online Tutors reviews",
    "online tutoring testimonials",
    "parent feedback online tutors",
    "student success stories",
  ],
});

export default async function ReviewsPage() {
  let reviews = REVIEWS.filter((item) => item.isPublished);
  try {
    const live = await readReviews(false);
    if (live.length > 0) {
      reviews = live;
    }
  } catch {
    // Fallback to static published reviews for JSON-LD
  }

  const reviewsJsonLd = buildReviewsJsonLd(reviews);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Reviews", path: "/reviews" },
        ])}
      />
      {reviewsJsonLd ? <JsonLd data={reviewsJsonLd} /> : null}
      <ReviewsView initialReviews={reviews.map(stripPrivateReviewFields)} />
    </>
  );
}
