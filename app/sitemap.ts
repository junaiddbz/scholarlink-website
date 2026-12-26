import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { readTutors } from "@/lib/store/tutors";
import { TUTOR_MEMBERS } from "@/lib/tutors";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const tutors = await readTutors(false).catch(() => TUTOR_MEMBERS);
  const activeTutors = tutors.length > 0 ? tutors : TUTOR_MEMBERS;

  const tutorRoutes: MetadataRoute.Sitemap = activeTutors.map((tutor) => ({
    url: `${SITE_URL}/tutors/${encodeURIComponent(tutor.id)}`,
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
      changeFrequency: "monthly",
      priority: 0.8,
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
      url: `${SITE_URL}/leave-review`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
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
