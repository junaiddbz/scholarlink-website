import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { JsonLd } from "@/components/layout/json-ld";
import { TutorProfileView } from "@/components/tutors/tutor-profile-view";
import { PROGRAM_CATEGORIES, PROGRAMS } from "@/lib/programs";
import { REVIEWS, stripPrivateReviewFields } from "@/lib/reviews";
import {
  buildBreadcrumbJsonLd,
  buildTutorPersonJsonLd,
  SITE_NAME,
  SITE_OG_IMAGE,
  SITE_URL,
} from "@/lib/seo";
import { readCategories, readPrograms } from "@/lib/store/catalog";
import { readReviews } from "@/lib/store/reviews";
import { readTutors } from "@/lib/store/tutors";
import {
  findTutorBySlugOrId,
  getTutorDegree,
  getTutorName,
  getTutorRole,
  isDemoShowcaseTutor,
  stripPrivateTutorFields,
  TUTOR_MEMBERS,
} from "@/lib/tutors";

export const revalidate = 60;

interface TutorProfilePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: TutorProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  const rawTutors = await readTutors(false).catch(() => TUTOR_MEMBERS);
  const activeTutors = (rawTutors.length > 0 ? rawTutors : TUTOR_MEMBERS).map(
    stripPrivateTutorFields
  );
  const match = findTutorBySlugOrId(activeTutors, id);

  if (!match) {
    return {
      title: "Tutor Not Found",
      robots: { index: false, follow: false },
    };
  }

  const { tutor, canonicalSlug } = match;
  const name = getTutorName(tutor);
  const role = getTutorRole(tutor);
  const degree = getTutorDegree(tutor);
  const bio = tutor.bio?.trim();
  const description = bio
    ? bio.length > 158
      ? `${bio.slice(0, 155).trimEnd()}...`
      : bio
    : `${name} (${degree}) — ${role} at ${SITE_NAME}. View qualifications, subjects taught, verified parent reviews, and book a free trial demo class.`;

  const canonicalPath = `/tutors/${encodeURIComponent(canonicalSlug)}`;
  const ogImages = tutor.image
    ? [{ url: tutor.image, alt: `${name} — ${role}` }]
    : [
        {
          url: SITE_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: `${name} — ${role} | ${SITE_NAME}`,
        },
      ];

  const isDemo = isDemoShowcaseTutor(tutor);

  return {
    title: `${name} — ${role}`,
    description,
    ...(isDemo ? { robots: { index: false, follow: true } } : {}),
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${name} — ${role} | ${SITE_NAME}`,
      description,
      url: `${SITE_URL}${canonicalPath}`,
      siteName: SITE_NAME,
      type: "profile",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} — ${role} | ${SITE_NAME}`,
      description,
      images: tutor.image ? [tutor.image] : [SITE_OG_IMAGE],
    },
  };
}

export default async function TutorProfilePage({ params }: TutorProfilePageProps) {
  const { id } = await params;
  const [liveTutors, livePrograms, liveCategories, liveReviews] =
    await Promise.all([
      readTutors(false).catch(() => TUTOR_MEMBERS),
      readPrograms(false).catch(() => PROGRAMS),
      readCategories(false).catch(() => PROGRAM_CATEGORIES),
      readReviews(false)
        .then((list) => list.map(stripPrivateReviewFields))
        .catch(() => REVIEWS.filter((r) => r.isPublished)),
    ]);

  const activeTutors = (liveTutors.length > 0 ? liveTutors : TUTOR_MEMBERS).map(
    stripPrivateTutorFields
  );
  const match = findTutorBySlugOrId(activeTutors, id);

  if (!match) {
    notFound();
  }

  if (match.matchedByLegacyId) {
    permanentRedirect(`/tutors/${encodeURIComponent(match.canonicalSlug)}`);
  }

  const { tutor, canonicalSlug } = match;
  const programs = livePrograms.length > 0 ? livePrograms : PROGRAMS;
  const categories =
    liveCategories.length > 0 ? liveCategories : PROGRAM_CATEGORIES;
  const reviews =
    liveReviews.length > 0 ? liveReviews : REVIEWS.filter((r) => r.isPublished);
  const name = getTutorName(tutor);
  const canonicalPath = `/tutors/${encodeURIComponent(canonicalSlug)}`;

  const assignedPrograms = programs.filter(
    (program) =>
      !program.isArchived &&
      !program.isDraft &&
      Array.isArray(program.tutorIds) &&
      program.tutorIds.includes(tutor.id)
  );

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Tutors", path: "/tutors" },
          { name, path: canonicalPath },
        ])}
      />
      <JsonLd
        data={buildTutorPersonJsonLd(tutor, canonicalPath, assignedPrograms)}
      />

      <TutorProfileView
        tutor={tutor}
        canonicalPath={canonicalPath}
        programs={programs}
        categories={categories}
        reviews={reviews}
      />
    </>
  );
}
