import type { Metadata } from "next";
import { BecomeTutorView } from "@/components/tutors/become-tutor-view";
import { JsonLd } from "@/components/layout/json-ld";
import { getTutorHiringConfig } from "@/lib/store/tutors";
import { DEFAULT_TUTOR_HIRING_CONFIG } from "@/lib/tutors";
import {
  buildBecomeTutorJsonLd,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Become a Tutor",
  description:
    "Teach online with Scholarlink Online Tutors. Apply to mentor students across the GCC, UK, Canada, and worldwide in IGCSE, O/A Levels, IELTS, Quran, Coding, and Creative Media.",
  path: "/become-a-tutor",
  keywords: [
    "become an online tutor",
    "online tutoring jobs",
    "teach IGCSE online",
    "O Level online teacher jobs",
    "online Quran teacher vacancies",
    "remote tutoring Pakistan",
    "Scholarlink tutor careers",
  ],
});

export default async function BecomeTutorPage() {
  let hiringConfig = DEFAULT_TUTOR_HIRING_CONFIG;
  try {
    hiringConfig = await getTutorHiringConfig();
  } catch {
    // Fallback to default hiring config for JSON-LD
  }

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Tutors", path: "/tutors" },
          { name: "Become a Tutor", path: "/become-a-tutor" },
        ])}
      />
      <JsonLd data={buildBecomeTutorJsonLd(hiringConfig)} />
      <BecomeTutorView initialHiringConfig={hiringConfig} />
    </>
  );
}
