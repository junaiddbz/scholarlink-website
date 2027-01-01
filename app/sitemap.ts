import type { MetadataRoute } from "next";
import { PROGRAM_CATEGORIES, PROGRAMS } from "@/lib/programs";
import { getProgramHref } from "@/lib/program-seo";
import { SITE_URL } from "@/lib/seo";
import { ALL_SEO_HUBS } from "@/lib/seo-hubs";
import { readCategories, readPrograms } from "@/lib/store/catalog";
import { readTutors } from "@/lib/store/tutors";
import {
  getTutorHref,
  isDemoShowcaseTutor,
  TUTOR_MEMBERS,
} from "@/lib/tutors";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [liveTutors, livePrograms, liveCategories] = await Promise.all([
    readTutors(false).catch(() => TUTOR_MEMBERS),
    readPrograms(false).catch(() => PROGRAMS),
    readCategories(false).catch(() => PROGRAM_CATEGORIES),
  ]);

  const activeTutors = (
    liveTutors.length > 0 ? liveTutors : TUTOR_MEMBERS
  ).filter((t) => !t.isArchived && !t.isDraft && !isDemoShowcaseTutor(t));

  const activePrograms = (
    livePrograms.length > 0 ? livePrograms : PROGRAMS
  ).filter((p) => !p.isArchived && !p.isDraft);

  const activeCategories =
    liveCategories.length > 0 ? liveCategories : PROGRAM_CATEGORIES;
  const categoryMap = new Map(activeCategories.map((c) => [c.id, c]));

  const hubRoutes: MetadataRoute.Sitemap = ALL_SEO_HUBS.map((hub) => ({
    url: `${SITE_URL}${hub.path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const programRoutes: MetadataRoute.Sitemap = activePrograms.map((program) => {
    const href = getProgramHref(
      program,
      categoryMap.get(program.category),
      activePrograms
    );
    return {
      url: `${SITE_URL}${href}`,
      lastModified: program.updatedAt ? new Date(program.updatedAt) : now,
      changeFrequency: "weekly",
      priority: 0.85,
    };
  });

  const tutorRoutes: MetadataRoute.Sitemap = activeTutors.map((tutor) => ({
    url: `${SITE_URL}${getTutorHref(tutor, activeTutors)}`,
    lastModified: tutor.updatedAt ? new Date(tutor.updatedAt) : now,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/academic-tutoring`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/courses`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    ...hubRoutes,
    ...programRoutes,
    {
      url: `${SITE_URL}/request-tutor`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/admissions`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/tutors`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    ...tutorRoutes,
    {
      url: `${SITE_URL}/become-a-tutor`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${SITE_URL}/reviews`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];
}
