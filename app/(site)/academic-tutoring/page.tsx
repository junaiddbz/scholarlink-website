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
  title: "Academic Tutoring — IGCSE, O/A Levels, IB & School Tutors",
  description:
    "Personalized 1-on-1 online Academic Tutoring in Maths, Physics, Chemistry, Biology, English, Humanities, and virtually any school or college subject for IGCSE, O/A Levels, IB, US, and GCC students.",
  path: "/academic-tutoring",
  keywords: [
    "online academic tutoring",
    "IGCSE online tutors",
    "O Level A Level online tutoring",
    "IB online maths science tutor",
    "1-on-1 school and college tutoring",
    "online physics chemistry biology tutor",
  ],
});

export default async function AcademicTutoringPage() {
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
  const tutoringPrograms = programs.filter(
    (program) => inferProgramType(program, catMap.get(program.category)) === "tutoring"
  );

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Academic Tutoring", path: "/academic-tutoring" },
        ])}
      />
      <JsonLd
        data={buildProgramListJsonLd(tutoringPrograms, {
          name: "Scholarlink Online Academic Tutoring",
          description:
            "Live 1-on-1 online Academic Tutoring for IGCSE, O/A Levels, IB, and school & college subjects.",
          basePath: "/academic-tutoring",
          paramKey: "program",
        })}
      />

      <Suspense
        fallback={
          <div className="bg-[#001d3d] py-32 text-center text-sm text-slate-300">
            Loading academic tutoring...
          </div>
        }
      >
        <ProgramHub
          mode="tutoring"
          initialCategories={categories}
          initialPrograms={programs}
          initialReviews={reviews}
          initialTutors={tutors}
        />
      </Suspense>
    </>
  );
}
