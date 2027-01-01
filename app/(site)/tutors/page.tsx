import type { Metadata } from "next";
import { TutorsView } from "@/components/tutors/tutors-view";
import { JsonLd } from "@/components/layout/json-ld";
import { readPrograms } from "@/lib/store/catalog";
import { readReviews } from "@/lib/store/reviews";
import { readTutors } from "@/lib/store/tutors";
import { PROGRAMS } from "@/lib/programs";
import { REVIEWS, stripPrivateReviewFields } from "@/lib/reviews";
import { stripPrivateTutorFields, TUTOR_MEMBERS } from "@/lib/tutors";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildTutorsJsonLd,
} from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Our Tutors",
  description:
    "Meet Scholarlink's vetted lead tutors and subject specialists teaching Maths, Sciences, English, Urdu, IELTS, Quran, Coding, and AI online.",
  path: "/tutors",
  keywords: [
    "qualified online tutors",
    "Scholarlink tutors",
    "online tutoring in Urdu",
    "O Level maths science tutors",
    "IELTS instructors online",
    "online Quran teachers",
  ],
});

export default async function TutorsPage() {
  const [liveTutors, livePrograms, liveReviews] = await Promise.all([
    readTutors(false).catch(() => TUTOR_MEMBERS),
    readPrograms(false).catch(() => PROGRAMS),
    readReviews(false)
      .then((list) => list.map(stripPrivateReviewFields))
      .catch(() => REVIEWS.filter((r) => r.isPublished)),
  ]);

  const tutors = liveTutors.length > 0 ? liveTutors : TUTOR_MEMBERS;
  const programs = livePrograms.length > 0 ? livePrograms : PROGRAMS;
  const reviews =
    liveReviews.length > 0 ? liveReviews : REVIEWS.filter((r) => r.isPublished);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Tutors", path: "/tutors" },
        ])}
      />
      <JsonLd data={buildTutorsJsonLd(tutors)} />

      <TutorsView
        initialTutors={tutors.map(stripPrivateTutorFields)}
        initialPrograms={programs}
        initialReviews={reviews}
      />
    </>
  );
}
