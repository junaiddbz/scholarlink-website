import {
  inferProgramType,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import type { FaqItem } from "@/lib/seo";
import type { TutorMember } from "@/lib/tutors";

export type SeoHubPillar = "tutoring" | "course";

export type SeoHubSlug =
  | "igcse-o-a-levels"
  | "ib-diploma"
  | "urdu-medium"
  | "computer-and-ai"
  | "languages-and-ielts"
  | "quran-studies"
  | "creative-media";

export interface SeoHubFact {
  label: string;
  value: string;
}

export interface SeoHubConfig {
  slug: SeoHubSlug;
  pillar: SeoHubPillar;
  path: string;
  shortLabel: string;
  eyebrow: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  heroDescription: string;
  overviewHeading: string;
  overviewParagraphs: string[];
  highlights: string[];
  facts: SeoHubFact[];
  faqs: FaqItem[];
  ctaLabel: string;
  ctaSource: string;
  relatedHubs: SeoHubSlug[];
  /** Optional category ID mapping for linking from Homepage ProgramCatalog */
  mappedCategoryId?: string;
}

export const SEO_HUBS: Record<SeoHubSlug, SeoHubConfig> = {
  "igcse-o-a-levels": {
    slug: "igcse-o-a-levels",
    pillar: "tutoring",
    path: "/academic-tutoring/igcse-o-a-levels",
    shortLabel: "IGCSE & O/A Levels",
    eyebrow: "Cambridge & Edexcel Exam Boards",
    title: "IGCSE, O Level & A Level Online Tutoring",
    seoTitle: "IGCSE, O Level & A Level Online Tutoring",
    seoDescription:
      "1-on-1 online tutoring for Cambridge IGCSE, GCSE, O & A Levels in Maths, Biology, Chemistry, Physics & English. Past-paper mastery & free demo.",
    keywords: [
      "IGCSE online tutoring",
      "O Level online tutoring",
      "A Level online tutors",
      "Cambridge IGCSE online tutor",
      "Edexcel GCSE online tutoring",
      "online tutoring IGCSE biology",
      "online tutoring mathematics",
    ],
    heroDescription:
      "Dedicated 1-on-1 online tutoring for Cambridge IGCSE, Edexcel GCSE, O Levels, and AS/A Levels, built around examiner reports, marking schemes, and topical past papers.",
    overviewHeading: "Structured Exam-Board Mastery for Top Grades",
    overviewParagraphs: [
      "Excelling in Cambridge IGCSE, O Levels, and A Levels requires more than textbook reading. Students need precise command-word understanding, Alternative-to-Practical (ATP) fluency, and timed past-paper habits.",
      "Scholarlink pairs each student with a vetted subject specialist across Maths (0580 / 4024 / 9709), Biology (0610 / 5090 / 9700), Chemistry (0620 / 5070 / 9701), Physics (0625 / 5054 / 9702), English, and Humanities, with flexible scheduling across the UK, UAE, Saudi Arabia, Qatar, Canada, and Pakistan.",
    ],
    highlights: [
      "Exact syllabus alignment for Cambridge CAIE, Edexcel IAL/GCSE, AQA, and OCR",
      "5-year topical & yearly past-paper drills graded against official marking schemes",
      "Dedicated support for Extended Theory, MCQ, and Alternative-to-Practical (ATP) papers",
      "Instruction in clear English or bilingual Urdu-English upon family preference",
    ],
    facts: [
      { label: "Exam Boards", value: "Cambridge CAIE · Edexcel · AQA" },
      { label: "Class Format", value: "1-on-1 Live Whiteboard" },
      { label: "Languages", value: "English & Bilingual Urdu" },
      { label: "Trial Class", value: "Complimentary Free Demo" },
    ],
    faqs: [
      {
        question: "Which IGCSE and O/A Level subjects can we book online?",
        answer:
          "We provide 1-on-1 tutors for Mathematics, Additional Maths, Biology, Chemistry, Physics, Combined/Triple Science, English Language & Literature, Urdu, Computer Science, Economics, Accounting, and Humanities.",
      },
      {
        question: "Do your tutors cover the latest 2025–2027 Cambridge syllabus updates?",
        answer:
          "Yes. Every lesson plan tracks current Cambridge CAIE and Edexcel syllabus codes, marking-scheme phrasing, and recent examiner reports.",
      },
      {
        question: "Can students join intensive past-paper revision before May/June or Oct/Nov exams?",
        answer:
          "Yes. We run focused 6-to-12-week exam revision plans alongside full-year subject support, tailored to the student's upcoming sitting.",
      },
    ],
    ctaLabel: "Book Free IGCSE / O-A Level Demo",
    ctaSource: "seo-hub-igcse-o-a-levels",
    relatedHubs: ["ib-diploma", "urdu-medium", "languages-and-ielts"],
  },
  "ib-diploma": {
    slug: "ib-diploma",
    pillar: "tutoring",
    path: "/academic-tutoring/ib-diploma",
    shortLabel: "IB Diploma & MYP",
    eyebrow: "International Baccalaureate",
    title: "IB Diploma & MYP Online Tutoring",
    seoTitle: "IB Diploma & MYP Online Tutoring (SL & HL)",
    seoDescription:
      "Live 1-on-1 IB Diploma & MYP online tutoring for Maths AA/AI, Biology, Chemistry, Physics & English (SL/HL). Concept mastery, IA guidance & free demo.",
    keywords: [
      "IB online tutoring",
      "IB Diploma online tutors",
      "IB Maths AA AI online tutor",
      "IB Biology Chemistry Physics SL HL tutor",
      "IB MYP online tutoring",
    ],
    heroDescription:
      "Personalized 1-on-1 IB MYP and Diploma Programme (SL & HL) online tutoring in Mathematics, Sciences, and English, focused on deep conceptual inquiry and criterion-based assessment.",
    overviewHeading: "Built for IB SL, HL & Criterion-Referenced Assessment",
    overviewParagraphs: [
      "The International Baccalaureate rewards analytical thinking, real-world application, and structured scientific/mathematical communication rather than rote memorization.",
      "Our IB subject specialists coach both Standard Level (SL) and Higher Level (HL) learners across IB Mathematics (AA & AI), Biology, Chemistry, Physics, and Language & Literature, supporting Paper 1, Paper 2, data-based questions, and Internal Assessment (IA) structure.",
    ],
    highlights: [
      "Specialized coaching for IB Maths AA/AI, IB Biology, Chemistry, Physics, and English",
      "Structured practice on data-response questions, extended essays, and lab analysis",
      "Criterion-aligned feedback to steadily lift predicted IB grades toward 6s and 7s",
      "Timezone-friendly scheduling for international school students in GCC, UK, Europe & Canada",
    ],
    facts: [
      { label: "Tracks", value: "IB MYP · IB DP (SL & HL)" },
      { label: "Class Format", value: "1-on-1 Live Online" },
      { label: "Timezones", value: "UK · GCC · Europe · Canada" },
      { label: "Trial Class", value: "Complimentary Free Demo" },
    ],
    faqs: [
      {
        question: "Do your IB tutors teach both SL and HL courses?",
        answer:
          "Yes. We match students with experienced tutors for both Standard Level (SL) and Higher Level (HL) tracks in Maths, Sciences, and English.",
      },
      {
        question: "Can Scholarlink help students prepare for IB mock exams and predicted grades?",
        answer:
          "Yes. We run diagnostic topic reviews, timed past-paper practice, and structured feedback cycles specifically aimed at strengthening predicted grades.",
      },
    ],
    ctaLabel: "Book Free IB Demo Class",
    ctaSource: "seo-hub-ib-diploma",
    relatedHubs: ["igcse-o-a-levels", "computer-and-ai", "languages-and-ielts"],
  },
  "urdu-medium": {
    slug: "urdu-medium",
    pillar: "tutoring",
    path: "/academic-tutoring/urdu-medium",
    shortLabel: "Online Tutoring in Urdu",
    eyebrow: "Bilingual Urdu & English Mentorship",
    title: "Online Tutoring in Urdu & Bilingual Support",
    seoTitle: "Online Tutoring in Urdu: Maths, Science & IGCSE",
    seoDescription:
      "1-on-1 online tutoring in Urdu & bilingual Urdu-English for Maths, Biology, Chemistry, Physics, English, Quran & O/A Levels across Pakistan, UK, GCC & Canada.",
    keywords: [
      "online tutoring in Urdu",
      "Urdu online tutor",
      "online tuition in Urdu",
      "online maths science tutor in Urdu",
      "bilingual Urdu English online tutoring",
      "Pakistani online tutors UK GCC Canada",
    ],
    heroDescription:
      "Learn Maths, Sciences, English, Computer Science, and Quran online with vetted mentors who explain concepts clearly in Urdu or bilingual Urdu-English while keeping written exams sharp.",
    overviewHeading: "Clear Explanations in Urdu, International Standards in Exams",
    overviewParagraphs: [
      "Many students grasp challenging Mathematics, Biology, Chemistry, Physics, or Coding concepts twice as fast when a patient teacher explains the core logic in Urdu alongside standard English academic terminology.",
      "Whether your family lives in Pakistan, the UAE, Saudi Arabia, Qatar, the UK, or Canada, or you want dedicated Urdu language and Cambridge O Level / IGCSE Urdu coaching, Scholarlink matches you with fluent Urdu-speaking subject specialists for live 1-on-1 classes.",
    ],
    highlights: [
      "Bilingual Urdu-English concept explanation for Maths, Physics, Chemistry, Biology & IT",
      "Dedicated Urdu reading, writing, spoken fluency & Cambridge O Level / IGCSE Urdu classes",
      "Ideal for expat families across GCC, UK, and Canada wanting culturally familiar mentors",
      "Vetted male and female tutors available across flexible evening & weekend slots",
    ],
    facts: [
      { label: "Languages", value: "Urdu · Bilingual Urdu-English" },
      { label: "Subjects", value: "Maths · Science · English · Urdu · Quran" },
      { label: "Regions", value: "Pakistan · GCC · UK · Canada" },
      { label: "Trial Class", value: "Complimentary Free Demo" },
    ],
    faqs: [
      {
        question: "Can my child study IGCSE or O/A Level Maths and Science explained in Urdu?",
        answer:
          "Yes! Many families prefer bilingual tutors who break down tough concepts clearly in Urdu while teaching all formulas, diagrams, and exam answers in accurate Cambridge/Edexcel English.",
      },
      {
        question: "Do you offer online Urdu language classes for children living in the UK, GCC, or Canada?",
        answer:
          "Yes. Our dedicated Urdu Language course builds conversational fluency, Urdu reading/writing, and GCSE/IGCSE/O Level Urdu exam readiness for overseas learners.",
      },
      {
        question: "Are female Urdu-speaking tutors available?",
        answer:
          "Yes. You can specify a preference for a female or male tutor when requesting your complimentary 1-on-1 trial class.",
      },
    ],
    ctaLabel: "Request an Urdu-Speaking Tutor",
    ctaSource: "seo-hub-urdu-medium",
    relatedHubs: ["igcse-o-a-levels", "languages-and-ielts", "quran-studies"],
  },
  "computer-and-ai": {
    slug: "computer-and-ai",
    pillar: "course",
    path: "/courses/computer-and-ai",
    shortLabel: "Computer, Coding & AI",
    eyebrow: "Future-Ready Technology Tracks",
    title: "Online Courses for AI, Coding & Computer Skills",
    seoTitle: "Online Courses for AI, ML, Python & Coding",
    seoDescription:
      "Live mentor-led online courses for AI Basics, Machine Learning, Python, Java, Robotics & IT skills. Hands-on projects, syllabus PDFs & free demo.",
    keywords: [
      "online courses for AI",
      "online AI courses for students",
      "online Python and Java course",
      "machine learning online course",
      "online computer courses with live tutor",
      "coding classes for kids and teens online",
    ],
    heroDescription:
      "Live, project-based online courses in Artificial Intelligence, Machine Learning, Python & Java programming, Robotics, and digital productivity, guided by real computer science mentors.",
    overviewHeading: "Learn AI & Coding Live With Mentors, Not Pre-Recorded Videos",
    overviewParagraphs: [
      "Students and young professionals learn technology fastest when they write real code, test real AI tools, and debug live with a mentor who answers questions on the spot.",
      "Scholarlink's Computer & AI department offers structured pathways from foundational digital literacy and AI Basics to Python, Java, Robotics, and Machine Learning Foundation, each backed by clear weekly milestones, practical mini-projects, and downloadable syllabus outlines.",
    ],
    highlights: [
      "Dedicated AI pathway: start with AI Basics and advance into Machine Learning Foundation",
      "Live hands-on coding in Python & Java with screen-sharing debugging and mini-projects",
      "Beginner-friendly tracks for school students (ages 11+), university learners, and professionals",
      "Available in English or Urdu-supported live 1-on-1 and small-group sessions",
    ],
    facts: [
      { label: "Tracks", value: "AI · ML · Python · Java · Robotics · Office" },
      { label: "Format", value: "1-on-1 & Small Group Live" },
      { label: "Skill Levels", value: "Beginner to Intermediate" },
      { label: "Trial Class", value: "Complimentary Free Demo" },
    ],
    faqs: [
      {
        question: "Which online AI course should a complete beginner start with?",
        answer:
          "Start with our 6–8 week AI Basics course (no coding required). Once comfortable, learners can progress into Python & Java Programming and then our 12-week Machine Learning Foundation track.",
      },
      {
        question: "Are Scholarlink's AI and coding courses suitable for school students?",
        answer:
          "Yes! Our mentors adapt pace and projects for middle school, high school (IGCSE/O-A Level/IB), university students, and adult beginners.",
      },
      {
        question: "Do students build portfolio projects during these courses?",
        answer:
          "Yes. Every technical track emphasizes hands-on assignments and guided capstone mini-projects so learners finish with demonstrable skills.",
      },
    ],
    ctaLabel: "Book Free AI / Coding Demo",
    ctaSource: "seo-hub-computer-and-ai",
    relatedHubs: ["creative-media", "igcse-o-a-levels", "languages-and-ielts"],
    mappedCategoryId: "computer",
  },
  "languages-and-ielts": {
    slug: "languages-and-ielts",
    pillar: "course",
    path: "/courses/languages-and-ielts",
    shortLabel: "Languages & IELTS",
    eyebrow: "Global Communication & Exam Prep",
    title: "Online English, IELTS, Urdu & Arabic Courses",
    seoTitle: "Online English, IELTS, Urdu & Arabic Courses",
    seoDescription:
      "Live 1-on-1 online English tutoring, IELTS preparation, Spoken English, Creative Writing, Urdu & Arabic courses with vetted tutors. Book a free demo.",
    keywords: [
      "online tutoring English",
      "online English courses",
      "online IELTS preparation course",
      "spoken English online classes",
      "online Urdu language course",
      "online Arabic language tutor",
    ],
    heroDescription:
      "Master English writing and speaking, hit your target IELTS band score, or build fluency in Urdu and Arabic through live interactive 1-on-1 and small-group classes.",
    overviewHeading: "Practical Fluency Backed by Live Mentor Feedback",
    overviewParagraphs: [
      "Language fluency grows through real speaking practice and direct written correction, which apps and passive videos cannot replace.",
      "From band-focused IELTS Academic & General Training to school English Literature, Spoken English confidence, Creative Writing, Arabic, and Urdu, our language instructors customize every lesson to your starting level and timeline.",
    ],
    highlights: [
      "1-on-1 IELTS Academic & General Training with timed Writing & Speaking mock assessments",
      "Academic English grammar, reading comprehension, essay writing & Spoken English fluency",
      "Native-speaker online Urdu and Arabic tracks for school exams and overseas families",
      "Flexible scheduling across UK, GCC, Canada, and Pakistan timezones",
    ],
    facts: [
      { label: "Languages", value: "English · IELTS · Urdu · Arabic" },
      { label: "Format", value: "1-on-1 & Small Group Live" },
      { label: "Skill Levels", value: "Beginner to Advanced" },
      { label: "Trial Class", value: "Complimentary Free Demo" },
    ],
    faqs: [
      {
        question: "Can I book 1-on-1 online English tutoring for writing and speaking together?",
        answer:
          "Yes. Our tutors design combined plans covering grammar accuracy, essay/creative writing, reading comprehension, and spoken confidence.",
      },
      {
        question: "How does your online IELTS preparation improve band scores?",
        answer:
          "We run diagnostic scoring across all four modules, give official rubric-based feedback on Writing Tasks 1 & 2, and practice live 1-on-1 Speaking mock interviews every week.",
      },
    ],
    ctaLabel: "Book Free Language / IELTS Demo",
    ctaSource: "seo-hub-languages-and-ielts",
    relatedHubs: ["urdu-medium", "igcse-o-a-levels", "quran-studies"],
    mappedCategoryId: "language",
  },
  "quran-studies": {
    slug: "quran-studies",
    pillar: "course",
    path: "/courses/quran-studies",
    shortLabel: "Quran & Tajweed",
    eyebrow: "Structured Islamic Learning",
    title: "Online Quran Classes: Nazra, Hifz, Tarjama & Tafseer",
    seoTitle: "Online Quran Classes: Nazra, Hifz & Tajweed",
    seoDescription:
      "1-on-1 online Quran classes with vetted male & female tutors for Noorani Qaida, Nazra with Tajweed, Hifz, Tarjama & Tafseer in English, Urdu & Arabic.",
    keywords: [
      "online Quran classes",
      "online Quran tutor",
      "online Nazra and Tajweed classes",
      "online Hifz program for kids",
      "female online Quran teacher",
      "Tarjama and Tafseer online course",
    ],
    heroDescription:
      "Patient, authentic 1-on-1 online Quran classes for children and adults covering Noorani Qaida, Nazra with Tajweed, structured Hifz memorization, Tarjama, and Tafseer.",
    overviewHeading: "Authentic Recitation & Understanding at Your Family's Schedule",
    overviewParagraphs: [
      "Scholarlink connects families worldwide with qualified male and female Quran teachers who combine authentic Tajweed knowledge with warm, patient pedagogy for children and adults alike.",
      "Every learner receives an individualized recitation or Hifz revision tracker with flexible timings suited to school and work schedules across the UK, UAE, Saudi Arabia, Qatar, Canada, US, and Pakistan.",
    ],
    highlights: [
      "Dedicated 1-on-1 live classes for Noorani Qaida, Nazra Quran, Tajweed, Hifz, Tarjama & Tafseer",
      "Vetted male and female Quran instructors fluent in English, Urdu, and Arabic",
      "Structured daily Sabaq, Sabqi, and Manzil revision plans for Hifz learners",
      "Safe, parent-monitored online classes with regular progress check-ins",
    ],
    facts: [
      { label: "Tracks", value: "Nazra · Tajweed · Hifz · Tarjama · Tafseer" },
      { label: "Instructors", value: "Vetted Male & Female Tutors" },
      { label: "Languages", value: "English · Urdu · Arabic" },
      { label: "Trial Class", value: "Complimentary Free Demo" },
    ],
    faqs: [
      {
        question: "Do you have female online Quran teachers for kids and sisters?",
        answer:
          "Yes. Families can request a qualified female or male Quran instructor directly in the free demo form.",
      },
      {
        question: "What ages do your online Quran classes accept?",
        answer:
          "We teach children from age 4+ (starting with Noorani Qaida) as well as teens and adult learners pursuing Tajweed refinement, Hifz, Tarjama, or Tafseer.",
      },
    ],
    ctaLabel: "Book Free Quran Trial Class",
    ctaSource: "seo-hub-quran-studies",
    relatedHubs: ["urdu-medium", "languages-and-ielts", "igcse-o-a-levels"],
    mappedCategoryId: "quran",
  },
  "creative-media": {
    slug: "creative-media",
    pillar: "course",
    path: "/courses/creative-media",
    shortLabel: "Creative Media & Design",
    eyebrow: "Design, Video & Digital Growth",
    title: "Online Graphic Design, Video Editing & Marketing Courses",
    seoTitle: "Online Graphic Design, Video & Marketing Courses",
    seoDescription:
      "Live online courses in Graphic Designing (Canva & Adobe), Video Editing & Animation, and Digital Marketing. Build a portfolio with mentor feedback.",
    keywords: [
      "online graphic design course",
      "Canva and Adobe course online",
      "online video editing and animation course",
      "digital marketing online course",
      "creative media courses for students",
    ],
    heroDescription:
      "Master Graphic Designing (Canva & Adobe), Video Editing & Animation, and Digital Marketing in live mentor-led sessions built around real-world portfolio projects.",
    overviewHeading: "Portfolio-Driven Creative Skills for Study, Brand & Freelance Work",
    overviewParagraphs: [
      "Whether you're a student exploring creative careers, an aspiring freelancer, or a business owner wanting sharper visual content, Scholarlink's Creative Media courses focus on real deliverables rather than dry tool tours.",
      "Every week you design brand assets, cut engaging short-form/long-form video edits, or map practical social media campaigns with direct live feedback from an experienced creative mentor.",
    ],
    highlights: [
      "Hands-on Graphic Designing in Canva and Adobe tools for branding and social media",
      "Modern Video Editing & Animation workflows for reels, YouTube, and storytelling",
      "Actionable Digital Marketing fundamentals: content strategy, audiences, and analytics",
      "Portfolio reviews & freelance readiness guidance included in every track",
    ],
    facts: [
      { label: "Tracks", value: "Design · Video & Animation · Marketing" },
      { label: "Format", value: "1-on-1 & Small Group Live" },
      { label: "Duration", value: "8–12 Weeks Practical" },
      { label: "Trial Class", value: "Complimentary Free Demo" },
    ],
    faqs: [
      {
        question: "Do I need an expensive laptop or paid Adobe subscription to begin?",
        answer:
          "No! Beginners can start Graphic Designing with Canva and accessible editing tools while learning core design and storytelling principles before scaling into Adobe workflows.",
      },
      {
        question: "Are these courses helpful for freelancing?",
        answer:
          "Yes. Every creative track builds portfolio pieces and pairs cleanly with our Freelancing Skills Bootcamp.",
      },
    ],
    ctaLabel: "Book Free Creative Media Demo",
    ctaSource: "seo-hub-creative-media",
    relatedHubs: ["computer-and-ai", "languages-and-ielts", "igcse-o-a-levels"],
    mappedCategoryId: "media",
  },
};

export const ALL_SEO_HUBS: SeoHubConfig[] = Object.values(SEO_HUBS);

export const TUTORING_SEO_HUBS: SeoHubConfig[] = ALL_SEO_HUBS.filter(
  (hub) => hub.pillar === "tutoring"
);

export const COURSE_SEO_HUBS: SeoHubConfig[] = ALL_SEO_HUBS.filter(
  (hub) => hub.pillar === "course"
);

export function getCourseCategoryHubHref(categoryId: string): string | null {
  const normalized = categoryId.trim().toLowerCase();
  const match = COURSE_SEO_HUBS.find(
    (hub) => hub.mappedCategoryId === normalized
  );
  return match ? match.path : null;
}

export function filterProgramsForSeoHub(
  hubSlug: SeoHubSlug,
  programs: Program[],
  categories: ProgramCategoryMeta[]
): Program[] {
  const catMap = new Map(categories.map((cat) => [cat.id, cat]));
  const active = programs.filter((p) => !p.isArchived && !p.isDraft);

  switch (hubSlug) {
    case "igcse-o-a-levels":
      return active.filter((p) => {
        const type = inferProgramType(p, catMap.get(p.category));
        if (type === "tutoring") return true;
        return p.id === "academic-english" || p.id === "language-urdu";
      });
    case "ib-diploma":
      return active.filter((p) => {
        const type = inferProgramType(p, catMap.get(p.category));
        if (type === "tutoring") return true;
        return p.id === "academic-english";
      });
    case "urdu-medium":
      return active.filter((p) => {
        const type = inferProgramType(p, catMap.get(p.category));
        if (type === "tutoring") return true;
        return (
          p.id === "language-urdu" ||
          p.id === "academic-english" ||
          p.id === "quran-nazra"
        );
      });
    case "computer-and-ai":
      return active.filter((p) => p.category === "computer");
    case "languages-and-ielts":
      return active.filter((p) => p.category === "language");
    case "quran-studies":
      return active.filter((p) => p.category === "quran");
    case "creative-media":
      return active.filter((p) => p.category === "media");
  }
}

export function filterTutorsForSeoHub(
  hubSlug: SeoHubSlug,
  tutors: TutorMember[],
  matchedPrograms: Program[]
): TutorMember[] {
  const active = tutors.filter((t) => !t.isArchived && !t.isDraft);
  const assignedIds = new Set<string>();
  for (const program of matchedPrograms) {
    for (const id of program.tutorIds ?? []) {
      assignedIds.add(id);
    }
  }

  const byAssignment = active.filter((t) => assignedIds.has(t.id));

  const keywordMatcher = (tutor: TutorMember): boolean => {
    const text = [
      tutor.role ?? "",
      tutor.degree ?? "",
      tutor.bio ?? "",
      ...(tutor.expertise ?? []),
      ...(tutor.curricula ?? []),
      ...(tutor.languages ?? []),
    ]
      .join(" ")
      .toLowerCase();

    switch (hubSlug) {
      case "igcse-o-a-levels":
        return /igcse|o\/a|o-level|a-level|gcse|maths|math|science|biology|chemistry|physics|english/.test(
          text
        );
      case "ib-diploma":
        return /\bib\b|maths|math|science|biology|chemistry|physics|english/.test(
          text
        );
      case "urdu-medium":
        return /urdu/.test(text);
      case "computer-and-ai":
        return /computer|coding|python|java|ai|machine learning|it\b|software/.test(
          text
        );
      case "languages-and-ielts":
        return /english|ielts|literature|urdu|arabic|writing|language/.test(
          text
        );
      case "quran-studies":
        return /quran|tajweed|hifz|nazra|arabic|islamic|almiya/.test(text);
      case "creative-media":
        return /media|video|graphic|design|canva|adobe|marketing/.test(text);
    }
  };

  const combined = new Map<string, TutorMember>();
  for (const tutor of byAssignment) {
    combined.set(tutor.id, tutor);
  }
  for (const tutor of active) {
    if (keywordMatcher(tutor)) {
      combined.set(tutor.id, tutor);
    }
  }

  return Array.from(combined.values()).slice(0, 6);
}
