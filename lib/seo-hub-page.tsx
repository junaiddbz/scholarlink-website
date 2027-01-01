import type { Metadata } from "next";
import { JsonLd } from "@/components/layout/json-ld";
import { SeoHubView } from "@/components/seo/seo-hub-view";
import { PROGRAM_CATEGORIES, PROGRAMS } from "@/lib/programs";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildProgramListJsonLd,
} from "@/lib/seo";
import {
  filterProgramsForSeoHub,
  filterTutorsForSeoHub,
  SEO_HUBS,
  type SeoHubSlug,
} from "@/lib/seo-hubs";
import { readCategories, readPrograms } from "@/lib/store/catalog";
import { readTutors } from "@/lib/store/tutors";
import {
  isDemoShowcaseTutor,
  stripPrivateTutorFields,
  TUTOR_MEMBERS,
} from "@/lib/tutors";

export function buildSeoHubMetadata(slug: SeoHubSlug): Metadata {
  const hub = SEO_HUBS[slug];
  return buildPageMetadata({
    title: hub.seoTitle,
    description: hub.seoDescription,
    path: hub.path,
    keywords: hub.keywords,
  });
}

export async function renderSeoHubPage(slug: SeoHubSlug) {
  const hub = SEO_HUBS[slug];
  const [livePrograms, liveCategories, liveTutors] = await Promise.all([
    readPrograms(false).catch(() => PROGRAMS),
    readCategories(false).catch(() => PROGRAM_CATEGORIES),
    readTutors(false)
      .then((list) => list.map(stripPrivateTutorFields))
      .catch(() => TUTOR_MEMBERS),
  ]);

  const allPrograms = livePrograms.length > 0 ? livePrograms : PROGRAMS;
  const categories =
    liveCategories.length > 0 ? liveCategories : PROGRAM_CATEGORIES;
  const allTutors = (
    liveTutors.length > 0 ? liveTutors : TUTOR_MEMBERS
  ).filter((t) => !t.isArchived && !t.isDraft && !isDemoShowcaseTutor(t));

  const matchedPrograms = filterProgramsForSeoHub(
    slug,
    allPrograms,
    categories
  );
  const matchedTutors = filterTutorsForSeoHub(
    slug,
    allTutors,
    matchedPrograms
  );

  const parentLabel =
    hub.pillar === "tutoring" ? "Academic Tutoring" : "Online Courses";
  const parentPath =
    hub.pillar === "tutoring" ? "/academic-tutoring" : "/courses";

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: parentLabel, path: parentPath },
          { name: hub.shortLabel, path: hub.path },
        ])}
      />
      <JsonLd
        data={buildProgramListJsonLd(matchedPrograms, {
          name: hub.title,
          description: hub.seoDescription,
          categories,
          allPrograms,
        })}
      />
      <JsonLd data={buildFaqJsonLd(hub.faqs)} />

      <SeoHubView
        hub={hub}
        programs={matchedPrograms}
        allPrograms={allPrograms}
        categories={categories}
        tutors={matchedTutors}
        allTutors={allTutors}
      />
    </>
  );
}
