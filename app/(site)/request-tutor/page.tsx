import type { Metadata } from "next";
import { TutorRequestForm } from "@/components/admissions/tutor-request-form";
import { JsonLd } from "@/components/layout/json-ld";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Book a Free Demo",
  description:
    "Get matched with a vetted 1-on-1 online tutor in under 60 seconds and book a free live trial demo class across UK, GCC, Canada, and Pakistan timezones.",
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

      <TutorRequestForm />
    </>
  );
}
