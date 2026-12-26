import type { Metadata } from "next";
import { Suspense } from "react";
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
  title: "Online Courses — Computer, Languages, Quran & Creative Media",
  description:
    "Explore Scholarlink's structured online courses in Computer & Coding (Python, AI, ML, Robotics), Languages & IELTS, Quran & Nazra, Graphic Design (Canva & Adobe), and Video Editing with syllabus PDFs.",
  path: "/courses",
  keywords: [
    "online computer courses",
    "IELTS preparation course online",
    "online Quran Nazra Hifz courses",
    "Python Java AI basics course online",
    "Canva graphic design video editing course",
    "online skill courses for students",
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
          { name: "Courses", path: "/courses" },
        ])}
      />
      <JsonLd
        data={buildProgramListJsonLd(coursePrograms, {
          name: "Scholarlink Online Courses",
          description:
            "Structured online courses across Computer & Tech, Languages & IELTS, Quran Studies, and Video & Photo Editing.",
          basePath: "/courses",
          paramKey: "course",
        })}
      />

      <Suspense
        fallback={
          <div className="bg-[#001d3d] py-32 text-center text-sm text-slate-300">
            Loading courses...
          </div>
        }
      >
        <ProgramHub
          mode="course"
          initialCategories={categories}
          initialPrograms={programs}
          initialReviews={reviews}
          initialTutors={tutors}
        />
      </Suspense>
    </>
  );
}
