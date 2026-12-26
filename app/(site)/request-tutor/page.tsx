import type { Metadata } from "next";
import { Suspense } from "react";
import { TutorRequestForm } from "@/components/admissions/tutor-request-form";
import { JsonLd } from "@/components/layout/json-ld";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Request a Tutor",
  description:
    "Request a specialized online tutor and book a free trial demo class with Scholarlink. Personalized 1-on-1 coaching across UK, GCC, Canada, and global timezones.",
  path: "/request-tutor",
  keywords: [
    "request online tutor",
    "book free demo tutoring class",
    "hire online tutor UK GCC Canada",
    "Scholarlink tutor request",
  ],
});

export default function RequestTutorPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Admissions", path: "/admissions" },
          { name: "Request a Tutor", path: "/request-tutor" },
        ])}
      />

      <Suspense
        fallback={
          <div className="bg-[#001d3d] py-32 text-center text-sm text-slate-300">
            Loading tutor request form...
          </div>
        }
      >
        <TutorRequestForm />
      </Suspense>
    </>
  );
}
