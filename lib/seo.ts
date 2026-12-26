import type { Metadata } from "next";
import type { Program } from "@/lib/programs";
import type { ReviewItem } from "@/lib/reviews";
import {
  getTutorDegree,
  getTutorName,
  getTutorRole,
  type TutorHiringConfig,
  type TutorMember,
} from "@/lib/tutors";

export const SITE_URL = "https://scholarlinktutors.com";
export const SITE_NAME = "Scholarlink Online Tutors";
export const SITE_SHORT_NAME = "Scholarlink";
export const SITE_TITLE = "Scholarlink | Online Tutoring & Courses";
export const SITE_DESCRIPTION =
  "Personalized online tutoring and skill development for students in the GCC, UK, Canada, Pakistan, and worldwide. Academic Tutoring, O/A Levels, IGCSE, IELTS, Quran, Coding, and Creative Media.";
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
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
}: PageMetadataInput): Metadata {
  const canonicalUrl = path.startsWith("/") ? path : `/${path}`;
  const fullTitle = `${title} | ${SITE_SHORT_NAME}`;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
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
        alternateName: "Scholarlink Academy",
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
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        publisher: {
          "@id": `${SITE_URL}/#organization`,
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
  basePath?: "/academic-tutoring" | "/courses" | "/programs";
  paramKey?: "program" | "course";
}

export function buildProgramListJsonLd(
  programs: Program[],
  options: ProgramListJsonLdOptions = {}
) {
  const basePath = options.basePath ?? "/programs";
  const paramKey = options.paramKey ?? (basePath === "/courses" ? "course" : "program");
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: options.name ?? "Scholarlink Academic Tutoring & Online Courses",
    description:
      options.description ??
      "Catalog of live 1-on-1 Academic Tutoring and structured Computer, Language, Quran, and Creative Media courses.",
    numberOfItems: programs.length,
    itemListElement: programs.slice(0, 30).map((program, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Course",
        name: program.title,
        description: program.description,
        educationalLevel: program.level,
        url: `${SITE_URL}${basePath}?${paramKey}=${encodeURIComponent(program.id)}`,
        provider: {
          "@type": "EducationalOrganization",
          name: SITE_NAME,
          sameAs: SITE_URL,
        },
      },
    })),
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

export function buildReviewsJsonLd(reviews: ReviewItem[]) {
  const published = reviews.filter((r) => r.isPublished && r.rating > 0);
  if (published.length === 0) {
    return null;
  }

  const totalRating = published.reduce((sum, item) => sum + item.rating, 0);
  const averageRating = Number((totalRating / published.length).toFixed(1));

  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: averageRating,
      reviewCount: published.length,
      bestRating: 5,
      worstRating: 1,
    },
    review: published.slice(0, 15).map((item) => ({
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
      ...(item.createdAt ? { datePublished: item.createdAt.slice(0, 10) } : {}),
    })),
  };
}

export function buildTutorsJsonLd(tutors: TutorMember[]) {
  const active = tutors.filter((t) => !t.isArchived);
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
        ...(tutor.expertise?.length ? { knowsAbout: tutor.expertise } : {}),
        worksFor: {
          "@id": `${SITE_URL}/#organization`,
        },
      },
    })),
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
