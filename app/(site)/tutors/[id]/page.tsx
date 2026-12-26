import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/layout/json-ld";
import { TutorProfileView } from "@/components/tutors/tutor-profile-view";
import { PROGRAM_CATEGORIES, PROGRAMS } from "@/lib/programs";
import { REVIEWS, stripPrivateReviewFields } from "@/lib/reviews";
import { buildBreadcrumbJsonLd, SITE_NAME, SITE_URL } from "@/lib/seo";
import { readCategories, readPrograms } from "@/lib/store/catalog";
import { readReviews } from "@/lib/store/reviews";
import { readTutors } from "@/lib/store/tutors";
import {
  getTutorDegree,
  getTutorName,
  getTutorRole,
  stripPrivateTutorFields,
  TUTOR_MEMBERS,
  type TutorMember,
} from "@/lib/tutors";

export const revalidate = 60;

interface TutorProfilePageProps {
  params: Promise<{ id: string }>;
}

function findActiveTutor(tutors: TutorMember[], rawId: string): TutorMember | null {
  let decoded = rawId;
  try {
    decoded = decodeURIComponent(rawId);
  } catch {
    decoded = rawId;
  }
  const normalized = decoded.trim().toLowerCase();
  if (!normalized) return null;

  return (
    tutors.find((item) => item.id.trim().toLowerCase() === normalized) ?? null
  );
}

export async function generateMetadata({
  params,
}: TutorProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  const rawTutors = await readTutors(false).catch(() => TUTOR_MEMBERS);
  const activeTutors = (rawTutors.length > 0 ? rawTutors : TUTOR_MEMBERS).map(
    stripPrivateTutorFields
  );
  const tutor = findActiveTutor(activeTutors, id);

  if (!tutor) {
    return {
      title: "Tutor Not Found",
      robots: { index: false, follow: false },
    };
  }

  const name = getTutorName(tutor);
  const role = getTutorRole(tutor);
  const degree = getTutorDegree(tutor);
  const bio = tutor.bio?.trim();
  const description = bio
    ? bio.length > 158
      ? `${bio.slice(0, 155).trimEnd()}...`
      : bio
    : `${name} (${degree}) — ${role} at ${SITE_NAME}. View qualifications, subjects taught, verified parent reviews, and book a free trial demo class.`;

  const canonicalPath = `/tutors/${encodeURIComponent(tutor.id)}`;
  const ogImages = tutor.image
    ? [{ url: tutor.image, alt: `${name} — ${role}` }]
    : [{ url: "/assets/logo.png", width: 512, height: 512, alt: SITE_NAME }];

  return {
    title: `${name} — ${role}`,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${name} — ${role} | ${SITE_NAME}`,
      description,
      url: `${SITE_URL}${canonicalPath}`,
      type: "profile",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} — ${role} | ${SITE_NAME}`,
      description,
      images: tutor.image ? [tutor.image] : ["/assets/logo.png"],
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
  const tutor = findActiveTutor(activeTutors, id);

  if (!tutor) {
    notFound();
  }

  const programs = livePrograms.length > 0 ? livePrograms : PROGRAMS;
  const categories =
    liveCategories.length > 0 ? liveCategories : PROGRAM_CATEGORIES;
  const reviews =
    liveReviews.length > 0 ? liveReviews : REVIEWS.filter((r) => r.isPublished);
  const name = getTutorName(tutor);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Tutors", path: "/tutors" },
          { name, path: `/tutors/${encodeURIComponent(tutor.id)}` },
        ])}
      />

      <TutorProfileView
        tutor={tutor}
        programs={programs}
        categories={categories}
        reviews={reviews}
      />
    </>
  );
}
