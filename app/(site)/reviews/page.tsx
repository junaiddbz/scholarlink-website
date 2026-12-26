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
  title: "Reviews",
  description:
    "Read verified reviews and testimonials from students and parents across Scholarlink's Academic Tutoring, IELTS, Quran, and digital skills programs.",
  path: "/reviews",
  keywords: [
    "Scholarlink reviews",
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
