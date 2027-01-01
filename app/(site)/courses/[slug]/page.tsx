import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { JsonLd } from "@/components/layout/json-ld";
import { ProgramDetailView } from "@/components/programs/program-detail-view";
import {
  inferProgramType,
  PROGRAM_CATEGORIES,
  PROGRAMS,
} from "@/lib/programs";
import {
  buildProgramSeoEnrichment,
  findProgramBySlugOrId,
  getProgramSlug,
  matchReviewsForProgram,
} from "@/lib/program-seo";
import { REVIEWS, stripPrivateReviewFields } from "@/lib/reviews";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildProgramCourseJsonLd,
} from "@/lib/seo";
import { readCategories, readPrograms } from "@/lib/store/catalog";
import { readReviews } from "@/lib/store/reviews";
import { readTutors } from "@/lib/store/tutors";
import {
  isDemoShowcaseTutor,
  stripPrivateTutorFields,
  TUTOR_MEMBERS,
} from "@/lib/tutors";

export const revalidate = 60;

interface CourseDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const catMap = new Map(PROGRAM_CATEGORIES.map((c) => [c.id, c]));
  return PROGRAMS.filter(
    (p) => inferProgramType(p, catMap.get(p.category)) === "course"
  ).map((program) => ({
    slug: getProgramSlug(program, PROGRAMS),
  }));
}

export async function generateMetadata({
  params,
}: CourseDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [livePrograms, liveCategories] = await Promise.all([
    readPrograms(false).catch(() => PROGRAMS),
    readCategories(false).catch(() => PROGRAM_CATEGORIES),
  ]);
  const programs = livePrograms.length > 0 ? livePrograms : PROGRAMS;
  const categories = liveCategories.length > 0 ? liveCategories : PROGRAM_CATEGORIES;

  const match = findProgramBySlugOrId(programs, categories, slug, "/courses");
  if (!match) {
    return {
      title: "Course Not Found",
      robots: { index: false, follow: false },
    };
  }

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const enrichment = buildProgramSeoEnrichment(
    match.program,
    catMap.get(match.program.category)
  );

  return buildPageMetadata({
    title: enrichment.seoTitle,
    description: enrichment.seoDescription,
    path: match.canonicalHref,
    keywords: enrichment.keywords,
  });
}

export default async function CourseDetailPage({
  params,
}: CourseDetailPageProps) {
  const { slug } = await params;
  const [livePrograms, liveCategories, liveTutors, liveReviews] =
    await Promise.all([
      readPrograms(false).catch(() => PROGRAMS),
      readCategories(false).catch(() => PROGRAM_CATEGORIES),
      readTutors(false)
        .then((list) => list.map(stripPrivateTutorFields))
        .catch(() => TUTOR_MEMBERS),
      readReviews(false)
        .then((list) => list.map(stripPrivateReviewFields))
        .catch(() => REVIEWS.filter((r) => r.isPublished)),
    ]);

  const programs = livePrograms.length > 0 ? livePrograms : PROGRAMS;
  const categories =
    liveCategories.length > 0 ? liveCategories : PROGRAM_CATEGORIES;
  const tutors = (liveTutors.length > 0 ? liveTutors : TUTOR_MEMBERS).filter(
    (t) => !t.isArchived && !t.isDraft && !isDemoShowcaseTutor(t)
  );
  const reviews =
    liveReviews.length > 0 ? liveReviews : REVIEWS.filter((r) => r.isPublished);

  const match = findProgramBySlugOrId(programs, categories, slug, "/courses");

  if (!match) {
    notFound();
  }

  if (match.needsRedirect) {
    permanentRedirect(match.canonicalHref);
  }

  const { program, canonicalSlug, canonicalHref } = match;
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const categoryMeta = catMap.get(program.category);
  const enrichment = buildProgramSeoEnrichment(program, categoryMeta);
  const matchedReviews = matchReviewsForProgram(program, reviews, false);

  const assignedIds = new Set(program.tutorIds ?? []);
  const explicitTutors = tutors.filter((t) => assignedIds.has(t.id));
  const titleLower = program.title.toLowerCase();
  const fallbackMatchedTutors =
    explicitTutors.length > 0
      ? explicitTutors
      : tutors
          .filter((t) => {
            const haystack = [
              t.role ?? "",
              ...(t.expertise ?? []),
              t.bio ?? "",
            ]
              .join(" ")
              .toLowerCase();
            const keyWord = titleLower.split(/\s+/)[0] ?? "";
            return (
              (keyWord.length >= 4 && haystack.includes(keyWord)) ||
              haystack.includes(program.category.toLowerCase())
            );
          })
          .slice(0, 4);

  const sameCategoryRelated = programs.filter(
    (item) => item.id !== program.id && item.category === program.category
  );
  const otherCourses = programs.filter(
    (item) =>
      item.id !== program.id &&
      item.category !== program.category &&
      inferProgramType(item, catMap.get(item.category)) === "course"
  );
  const relatedPrograms = [...sameCategoryRelated, ...otherCourses].slice(0, 5);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Online Courses", path: "/courses" },
          { name: program.title, path: canonicalHref },
        ])}
      />
      <JsonLd
        data={buildProgramCourseJsonLd({
          program,
          categoryMeta,
          canonicalPath: canonicalHref,
          description: enrichment.seoDescription,
          matchedReviews,
          assignedTutors: fallbackMatchedTutors,
          allTutors: tutors,
        })}
      />
      {enrichment.faqs.length > 0 ? (
        <JsonLd data={buildFaqJsonLd(enrichment.faqs)} />
      ) : null}

      <ProgramDetailView
        program={program}
        canonicalSlug={canonicalSlug}
        categoryMeta={categoryMeta}
        enrichment={enrichment}
        assignedTutors={fallbackMatchedTutors}
        allTutors={tutors}
        matchedReviews={matchedReviews}
        relatedPrograms={relatedPrograms}
        allPrograms={programs}
        categories={categories}
      />
    </>
  );
}
