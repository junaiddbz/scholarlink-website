import type { Metadata } from "next";
import { Suspense } from "react";
import { LeaveReviewForm } from "@/components/reviews/leave-review-form";
import { JsonLd } from "@/components/layout/json-ld";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Leave a Review",
  description:
    "Share your verified parent or student review for your Scholarlink course and tutor. Rate both the program and mentor with optional photo or video feedback.",
  path: "/leave-review",
  robots: {
    index: false,
    follow: true,
  },
  keywords: [
    "Scholarlink reviews",
    "leave a review Scholarlink",
    "rate online tutor",
    "student and parent feedback",
  ],
});

export default function LeaveReviewPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Reviews", path: "/reviews" },
          { name: "Leave a Review", path: "/leave-review" },
        ])}
      />

      <Suspense
        fallback={
          <div className="bg-[#001d3d] py-32 text-center text-sm text-slate-300 dark:bg-black">
            Loading review form...
          </div>
        }
      >
        <LeaveReviewForm />
      </Suspense>
    </>
  );
}
