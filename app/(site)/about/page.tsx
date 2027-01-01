import type { Metadata } from "next";
import { AboutView } from "@/components/about/about-view";
import { JsonLd } from "@/components/layout/json-ld";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About Us",
  description:
    "Learn about Scholarlink Online Tutors, our vetted faculty, and personalized 1-on-1 online education for families in the GCC, UK, Canada & Pakistan.",
  path: "/about",
  keywords: [
    "about Scholarlink",
    "online tutoring academy",
    "global online education",
    "values-centered tutoring",
  ],
});

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About Us", path: "/about" },
        ])}
      />
      <AboutView />
    </>
  );
}
