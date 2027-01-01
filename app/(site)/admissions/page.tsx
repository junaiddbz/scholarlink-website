import type { Metadata } from "next";
import { AdmissionsHub } from "@/components/admissions/admissions-hub";
import { ADMISSIONS_FAQS, AdmissionsFaq } from "@/components/admissions/admissions-faq";
import { JsonLd } from "@/components/layout/json-ld";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "Admissions & Free Demo",
  description:
    "Simple 4-step enrollment with a complimentary 1-on-1 trial demo class. Personalized online tutoring schedules across GCC, UK, Canada, and Pakistan timezones.",
  path: "/admissions",
  keywords: [
    "online tutoring admissions",
    "free demo tutoring class",
    "enroll Scholarlink Online Tutors",
    "international online tuition application",
  ],
});

export default function AdmissionsPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Admissions", path: "/admissions" },
        ])}
      />
      <JsonLd data={buildFaqJsonLd(ADMISSIONS_FAQS)} />
      <AdmissionsHub />
      <AdmissionsFaq />
    </>
  );
}
