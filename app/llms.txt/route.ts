import { NextResponse } from "next/server";
import {
  inferProgramType,
  PROGRAM_CATEGORIES,
  PROGRAMS,
} from "@/lib/programs";
import { getProgramHref } from "@/lib/program-seo";
import {
  SITE_DESCRIPTION,
  SITE_EMAIL,
  SITE_NAME,
  SITE_PHONE,
  SITE_URL,
} from "@/lib/seo";
import { COURSE_SEO_HUBS, TUTORING_SEO_HUBS } from "@/lib/seo-hubs";
import { readCategories, readPrograms } from "@/lib/store/catalog";
import { readTutors } from "@/lib/store/tutors";
import {
  getTutorDegree,
  getTutorHref,
  getTutorName,
  getTutorRole,
  isDemoShowcaseTutor,
  TUTOR_MEMBERS,
} from "@/lib/tutors";

export const revalidate = 3600;

export async function GET() {
  const [livePrograms, liveCategories, liveTutors] = await Promise.all([
    readPrograms(false).catch(() => PROGRAMS),
    readCategories(false).catch(() => PROGRAM_CATEGORIES),
    readTutors(false).catch(() => TUTOR_MEMBERS),
  ]);

  const programs = (livePrograms.length > 0 ? livePrograms : PROGRAMS).filter(
    (p) => !p.isArchived && !p.isDraft
  );
  const categories =
    liveCategories.length > 0 ? liveCategories : PROGRAM_CATEGORIES;
  const tutors = (liveTutors.length > 0 ? liveTutors : TUTOR_MEMBERS).filter(
    (t) => !t.isArchived && !t.isDraft && !isDemoShowcaseTutor(t)
  );

  const catMap = new Map(categories.map((c) => [c.id, c]));

  const tutoringPrograms = programs.filter(
    (p) => inferProgramType(p, catMap.get(p.category)) === "tutoring"
  );
  const coursePrograms = programs.filter(
    (p) => inferProgramType(p, catMap.get(p.category)) === "course"
  );

  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## Academy Facts",
    `- Canonical Website: ${SITE_URL}`,
    "- Format: 100% live 1-on-1 online tutoring and small-group interactive courses (no pre-recorded-only tracks)",
    "- Teaching Languages: English, Urdu (bilingual Urdu-English available across subjects), and Arabic (Quran tracks)",
    "- Regions Served: United Kingdom, UAE, Saudi Arabia, Qatar, GCC, Canada, Pakistan, and worldwide timezones",
    "- Trial Policy: Complimentary 1-on-1 free trial demo class before enrollment",
    `- Book a Free Demo: ${SITE_URL}/request-tutor`,
    `- Admissions Email: ${SITE_EMAIL}`,
    `- Admissions WhatsApp / Phone: ${SITE_PHONE}`,
    "",
    "## Core Pillar Pages",
    `- [Homepage](${SITE_URL}/): Overview of Scholarlink Online Tutors, academic tutoring, courses, and admissions.`,
    `- [Academic Tutoring](${SITE_URL}/academic-tutoring): 1-on-1 online tutoring for IGCSE, O/A Levels, IB, GCSE, and school Grades 1-12.`,
    `- [Online Courses](${SITE_URL}/courses): Live mentor-led courses in AI, Machine Learning, Python, English, IELTS, Urdu, Quran, and Creative Media.`,
    `- [Our Tutors](${SITE_URL}/tutors): Vetted lead tutors and subject specialists.`,
    `- [Admissions & Free Demo](${SITE_URL}/admissions): 4-step enrollment flow and frequently asked questions.`,
    `- [Student & Parent Reviews](${SITE_URL}/reviews): Verified family reviews across UK, GCC, Canada, and Pakistan.`,
    `- [Book a Free Demo](${SITE_URL}/request-tutor): 60-second tutor matching form.`,
    `- [Become a Tutor](${SITE_URL}/become-a-tutor): Online tutor recruitment portal.`,
    "",
    "## Specialty Hubs (Exam Boards, Medium & Course Tracks)",
    ...TUTORING_SEO_HUBS.map(
      (hub) => `- [${hub.title}](${SITE_URL}${hub.path}): ${hub.seoDescription}`
    ),
    ...COURSE_SEO_HUBS.map(
      (hub) => `- [${hub.title}](${SITE_URL}${hub.path}): ${hub.seoDescription}`
    ),
    "",
    "## 1-on-1 Academic Tutoring Subjects",
    ...tutoringPrograms.map((program) => {
      const href = getProgramHref(
        program,
        catMap.get(program.category),
        programs
      );
      return `- [${program.title}](${SITE_URL}${href}): ${program.description}`;
    }),
    "",
    "## Live Online Courses",
    ...coursePrograms.map((program) => {
      const href = getProgramHref(
        program,
        catMap.get(program.category),
        programs
      );
      const catTitle = catMap.get(program.category)?.title ?? "Course";
      return `- [${program.title}](${SITE_URL}${href}) (${catTitle} · ${program.level}): ${program.description}`;
    }),
    "",
    "## Vetted Tutors",
    ...tutors.map((tutor) => {
      const href = getTutorHref(tutor, tutors);
      const langs = tutor.languages?.length
        ? ` · Languages: ${tutor.languages.join(", ")}`
        : "";
      return `- [${getTutorName(tutor)}](${SITE_URL}${href}) — ${getTutorRole(tutor)} (${getTutorDegree(tutor)}${langs})`;
    }),
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
