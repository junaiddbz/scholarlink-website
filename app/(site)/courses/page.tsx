import type { Metadata } from "next";
import { ProgramHub } from "@/components/programs/program-hub";
import { JsonLd } from "@/components/layout/json-ld";
import { readCategories, readPrograms } from "@/lib/store/catalog";
import { readReviews } from "@/lib/store/reviews";
import { readTutors } from "@/lib/store/tutors";
import {
  inferProgramType,
  PROGRAM_CATEGORIES,
  PROGRAMS,
} from "@/lib/programs";
import { REVIEWS, stripPrivateReviewFields } from "@/lib/reviews";
import { stripPrivateTutorFields, TUTOR_MEMBERS } from "@/lib/tutors";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildProgramListJsonLd,
} from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Online Courses",
  description:
    "Live online courses in AI, Machine Learning, Python, English, IELTS, Urdu, Quran & Creative Media with syllabus PDFs and a free live demo class.",
  path: "/courses",
  keywords: [
    "online courses",
    "online courses for AI",
    "online tutoring English",
    "online computer courses",
    "IELTS preparation course online",
    "online Quran Nazra Hifz courses",
    "Python Java AI basics course online",
    "Canva graphic design video editing course",
  ],
});

export default async function CoursesPage() {
  const [livePrograms, liveCategories, liveReviews, liveTutors] = await Promise.all([
    readPrograms(false).catch(() => PROGRAMS),
    readCategories(false).catch(() => PROGRAM_CATEGORIES),
    readReviews(false)
      .then((list) => list.map(stripPrivateReviewFields))
      .catch(() => REVIEWS.filter((r) => r.isPublished)),
    readTutors(false)
      .then((list) => list.map(stripPrivateTutorFields))
      .catch(() => TUTOR_MEMBERS),
  ]);

  const programs = livePrograms.length > 0 ? livePrograms : PROGRAMS;
  const categories = liveCategories.length > 0 ? liveCategories : PROGRAM_CATEGORIES;
  const reviews =
    liveReviews.length > 0 ? liveReviews : REVIEWS.filter((r) => r.isPublished);
  const tutors = liveTutors.length > 0 ? liveTutors : TUTOR_MEMBERS;

  const catMap = new Map(categories.map((cat) => [cat.id, cat]));
  const coursePrograms = programs.filter(
    (program) => inferProgramType(program, catMap.get(program.category)) === "course"
  );

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Online Courses", path: "/courses" },
        ])}
      />
      <JsonLd
        data={buildProgramListJsonLd(coursePrograms, {
          name: "Scholarlink Online Courses",
          description:
            "Structured online courses across Computer & AI, Languages & IELTS, Quran Studies, and Creative Media.",
          categories,
          allPrograms: programs,
        })}
      />

      <ProgramHub
        mode="course"
        initialCategories={categories}
        initialPrograms={programs}
        initialReviews={reviews}
        initialTutors={tutors}
      />
    </>
  );
}
