import type { Metadata } from "next";
import {
  formatProgramBoardsSummary,
  inferProgramCurricula,
  inferProgramType,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import { getProgramHref } from "@/lib/program-seo";
import type { ReviewItem } from "@/lib/reviews";
import {
  getTutorDegree,
  getTutorHref,
  getTutorName,
  getTutorRole,
  type TutorHiringConfig,
  type TutorMember,
} from "@/lib/tutors";

export const SITE_URL = "https://scholarlinktutors.com";
export const SITE_NAME = "Scholarlink Online Tutors";
export const SITE_SHORT_NAME = "Scholarlink";
export const SITE_TITLE =
  "Scholarlink Online Tutors — 1-on-1 Tutoring & Courses";
export const SITE_DESCRIPTION =
  "Live 1-on-1 online tutoring & courses for GCC, UK, Canada & Pakistan. IGCSE, O/A Levels, IB, Maths, Sciences, English, Urdu, AI, Coding, IELTS & Quran.";
export const SITE_EMAIL = "scholarlinkonlinetutors@gmail.com";
export const SITE_PHONE = "+923310207775";
export const SITE_OG_IMAGE = "/assets/brand/og-image.png";

export const SITE_SOCIALS = [
  "https://www.instagram.com/scholarlink_online_tutors_",
  "https://www.youtube.com/@scholarlinkonlinetutors",
];

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  robots?: Metadata["robots"];
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
  robots,
}: PageMetadataInput): Metadata {
  const canonicalUrl = path.startsWith("/") ? path : `/${path}`;
  const fullTitle = `${title} | ${SITE_SHORT_NAME}`;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    ...(robots ? { robots } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      locale: "en_US",
      url: `${SITE_URL}${canonicalUrl}`,
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      images: [
        {
          url: SITE_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: `${title} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [SITE_OG_IMAGE],
    },
  };
}

export function buildEducationalOrgJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: [
          "Scholarlink",
          "Scholarlink Tutors",
          "Scholarlink Academy",
        ],
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/assets/brand/icon-512.png`,
          width: 512,
          height: 512,
        },
        image: `${SITE_URL}${SITE_OG_IMAGE}`,
        description: SITE_DESCRIPTION,
        email: SITE_EMAIL,
        telephone: SITE_PHONE,
        sameAs: SITE_SOCIALS,
        areaServed: [
          "United Kingdom",
          "United Arab Emirates",
          "Saudi Arabia",
          "Qatar",
          "Canada",
          "Pakistan",
          "Worldwide",
        ],
        contactPoint: [
          {
            "@type": "ContactPoint",
            telephone: SITE_PHONE,
            email: SITE_EMAIL,
            contactType: "admissions",
            availableLanguage: ["English", "Urdu", "Arabic"],
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        alternateName: [
          "Scholarlink",
          "Scholarlink Tutors",
          "Scholarlink Academy",
        ],
        description: SITE_DESCRIPTION,
        publisher: {
          "@id": `${SITE_URL}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/courses?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
        inLanguage: "en",
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}

export interface ProgramListJsonLdOptions {
  name?: string;
  description?: string;
  categories?: ProgramCategoryMeta[];
  allPrograms?: Program[];
}

export function buildProgramListJsonLd(
  programs: Program[],
  options: ProgramListJsonLdOptions = {}
) {
  const catMap = new Map(
    (options.categories ?? []).map((cat) => [cat.id, cat])
  );
  const pool = options.allPrograms ?? programs;

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: options.name ?? "Scholarlink Academic Tutoring & Online Courses",
    description:
      options.description ??
      "Catalog of live 1-on-1 Academic Tutoring and structured Computer, Language, Quran, and Creative Media courses.",
    numberOfItems: programs.length,
    itemListElement: programs.slice(0, 40).map((program, index) => {
      const href = getProgramHref(program, catMap.get(program.category), pool);
      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Course",
          name: program.title,
          description: program.description,
          educationalLevel: program.level,
          url: `${SITE_URL}${href}`,
          provider: {
            "@type": "EducationalOrganization",
            "@id": `${SITE_URL}/#organization`,
            name: SITE_NAME,
            sameAs: SITE_URL,
          },
        },
      };
    }),
  };
}

export function buildProgramCourseJsonLd(options: {
  program: Program;
  categoryMeta?: ProgramCategoryMeta;
  canonicalPath: string;
  description: string;
  matchedReviews?: ReviewItem[];
  assignedTutors?: TutorMember[];
  allTutors?: TutorMember[];
}) {
  const {
    program,
    categoryMeta,
    canonicalPath,
    description,
    matchedReviews = [],
    assignedTutors = [],
    allTutors = [],
  } = options;

  const isTutoring = inferProgramType(program, categoryMeta) === "tutoring";
  const curricula = inferProgramCurricula(program, categoryMeta);
  const publishedReviews = matchedReviews.filter(
    (r) => r.isPublished && r.rating > 0
  );

  const averageRating =
    publishedReviews.length > 0
      ? Number(
          (
            publishedReviews.reduce((sum, r) => sum + r.rating, 0) /
            publishedReviews.length
          ).toFixed(1)
        )
      : null;

  return {
    "@context": "https://schema.org",
    "@type": "Course",
    "@id": `${SITE_URL}${canonicalPath}#course`,
    name: program.title,
    description,
    url: `${SITE_URL}${canonicalPath}`,
    educationalLevel: isTutoring
      ? formatProgramBoardsSummary(curricula)
      : program.level,
    inLanguage: ["en", "ur"],
    availableLanguage: ["English", "Urdu"],
    courseMode: "online",
    provider: {
      "@type": "EducationalOrganization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      sameAs: SITE_URL,
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: program.duration?.trim() || "Flexible weekly sessions",
      ...(assignedTutors.length > 0
        ? {
            instructor: assignedTutors.slice(0, 6).map((tutor) => ({
              "@type": "Person",
              name: getTutorName(tutor),
              jobTitle: getTutorRole(tutor),
              url: `${SITE_URL}${getTutorHref(tutor, allTutors)}`,
            })),
          }
        : {}),
    },
    ...(averageRating && publishedReviews.length > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: averageRating,
            reviewCount: publishedReviews.length,
            bestRating: 5,
            worstRating: 1,
          },
          review: publishedReviews.slice(0, 10).map((item) => ({
            "@type": "Review",
            author: {
              "@type": "Person",
              name: item.authorName,
            },
            reviewRating: {
              "@type": "Rating",
              ratingValue: item.rating,
              bestRating: 5,
              worstRating: 1,
            },
            reviewBody: item.content,
            ...(item.createdAt
              ? { datePublished: item.createdAt.slice(0, 10) }
              : {}),
          })),
        }
      : {}),
  };
}

export interface FaqItem {
  question: string;
  answer: string;
}

export function buildFaqJsonLd(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

/**
 * Policy-compliant Reviews schema (avoids self-serving Organization aggregateRating
 * penalties while exposing verified review entries cleanly to search engines).
 */
export function buildReviewsJsonLd(reviews: ReviewItem[]) {
  const published = reviews.filter((r) => r.isPublished && r.rating > 0);
  if (published.length === 0) {
    return null;
  }

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE_URL}/reviews#webpage`,
    name: `Student & Parent Reviews | ${SITE_NAME}`,
    url: `${SITE_URL}/reviews`,
    isPartOf: {
      "@id": `${SITE_URL}/#website`,
    },
    about: {
      "@id": `${SITE_URL}/#organization`,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: published.length,
      itemListElement: published.slice(0, 15).map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Review",
          author: {
            "@type": "Person",
            name: item.authorName,
          },
          itemReviewed: {
            "@type": "Course",
            name:
              item.courseTitle?.trim() ||
              item.program?.trim() ||
              "Scholarlink Online Tutoring",
            provider: {
              "@id": `${SITE_URL}/#organization`,
            },
          },
          reviewRating: {
            "@type": "Rating",
            ratingValue: item.rating,
            bestRating: 5,
            worstRating: 1,
          },
          reviewBody: item.content,
          ...(item.createdAt
            ? { datePublished: item.createdAt.slice(0, 10) }
            : {}),
        },
      })),
    },
  };
}

export function buildTutorsJsonLd(tutors: TutorMember[]) {
  const active = tutors.filter((t) => !t.isArchived && !t.isDraft);
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Scholarlink Online Tutors",
    description:
      "Vetted lead tutors and subject specialists teaching online across Academic, IELTS, Quran, Coding, and Creative Media tracks.",
    numberOfItems: active.length,
    itemListElement: active.slice(0, 30).map((tutor, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Person",
        name: getTutorName(tutor),
        jobTitle: getTutorRole(tutor),
        description: getTutorDegree(tutor),
        url: `${SITE_URL}${getTutorHref(tutor, active)}`,
        ...(tutor.expertise?.length ? { knowsAbout: tutor.expertise } : {}),
        ...(tutor.languages?.length ? { knowsLanguage: tutor.languages } : {}),
        worksFor: {
          "@id": `${SITE_URL}/#organization`,
        },
      },
    })),
  };
}

export function buildTutorPersonJsonLd(
  tutor: TutorMember,
  canonicalPath: string,
  assignedPrograms: Program[] = []
) {
  const name = getTutorName(tutor);
  const role = getTutorRole(tutor);
  const degree = getTutorDegree(tutor);
  const knowsAbout = Array.from(
    new Set([
      ...(tutor.expertise ?? []),
      ...(tutor.curricula ?? []),
      ...assignedPrograms.map((p) => p.title),
    ])
  ).filter(Boolean);

  const alumniOf = (tutor.education ?? [])
    .map((edu) => edu.institution?.trim())
    .filter((inst): inst is string => Boolean(inst))
    .map((inst) => ({
      "@type": "EducationalOrganization",
      name: inst,
    }));

  const sameAs = [
    tutor.socialLinks?.linkedin,
    tutor.socialLinks?.portfolio,
  ].filter((url): url is string => Boolean(url?.trim()));

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE_URL}${canonicalPath}#person`,
    name,
    jobTitle: role,
    description: tutor.bio?.trim() || `${name} (${degree}) — ${role} at ${SITE_NAME}.`,
    url: `${SITE_URL}${canonicalPath}`,
    image: tutor.image
      ? tutor.image.startsWith("http")
        ? tutor.image
        : `${SITE_URL}${tutor.image}`
      : `${SITE_URL}${SITE_OG_IMAGE}`,
    ...(knowsAbout.length > 0 ? { knowsAbout } : {}),
    ...(tutor.languages?.length ? { knowsLanguage: tutor.languages } : {}),
    ...(alumniOf.length > 0 ? { alumniOf } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    worksFor: {
      "@type": "EducationalOrganization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
}

export function buildBecomeTutorJsonLd(config: TutorHiringConfig) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `Become an Online Tutor | ${SITE_NAME}`,
    url: `${SITE_URL}/become-a-tutor`,
    description:
      "Apply to teach online with Scholarlink Online Tutors across IGCSE, O/A Levels, IELTS, Quran, Coding, and Creative Media.",
    isPartOf: {
      "@id": `${SITE_URL}/#website`,
    },
    about: config.prioritySubjects,
  };
}
