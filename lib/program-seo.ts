import {
  formatProgramBoardsSummary,
  formatTutoringSchedule,
  inferProgramCurricula,
  inferProgramType,
  normalizeToken,
  type Program,
  type ProgramCategoryMeta,
  type ProgramType,
} from "@/lib/programs";
import type { ReviewItem } from "@/lib/reviews";
import type { FaqItem } from "@/lib/seo";

/**
 * Curated canonical slugs for built-in programs so URLs stay short,
 * clean, and keyword-focused (e.g. /academic-tutoring/biology, /courses/ai-basics).
 */
const CURATED_PROGRAM_SLUGS: Record<string, string> = {
  "academic-maths": "mathematics",
  "academic-biology": "biology",
  "academic-chemistry": "chemistry",
  "academic-physics": "physics",
  "academic-triple-science": "triple-science",
  "academic-humanities": "humanities",
  "academic-english": "english",
  "academic-ielts": "ielts-preparation",
  "academic-spoken-english": "spoken-english",
  "language-arabic": "arabic-language",
  "language-urdu": "urdu-language",
  "language-creative-writing": "creative-writing",
  "quran-nazra": "nazra-quran",
  "quran-hifz": "hifz-program",
  "quran-tarjama": "tarjama-ul-quran",
  "quran-tafseer": "tafseer-studies",
  "computer-office-automation": "ms-office-automation",
  "computer-intro-programming": "it-essentials",
  "computer-programming-languages": "python-and-java",
  "computer-ai-basic": "ai-basics",
  "computer-ml-foundation": "machine-learning-foundation",
  "computer-robotics-foundation": "robotics-foundation",
  "computer-freelancing-skills": "freelancing-skills",
  "media-video-editing": "video-editing-and-animation",
  "media-photo-editing": "graphic-designing",
  "media-digital-marketing": "digital-marketing",
};

/**
 * Reserved hub slugs so dynamic program slugs never collide with our static SEO hub routes.
 */
const RESERVED_HUB_SLUGS = new Set([
  "igcse-o-a-levels",
  "ib-diploma",
  "urdu-medium",
  "computer-and-ai",
  "languages-and-ielts",
  "quran-studies",
  "creative-media",
]);

export function getProgramSlug(
  program: Pick<Program, "id" | "title" | "slug">,
  allPrograms?: Array<Pick<Program, "id" | "title" | "slug">>
): string {
  const explicit = normalizeToken(program.slug);
  let base =
    explicit ||
    CURATED_PROGRAM_SLUGS[program.id] ||
    normalizeToken(program.title) ||
    normalizeToken(program.id) ||
    program.id.toLowerCase();

  if (RESERVED_HUB_SLUGS.has(base)) {
    base = `${base}-track`;
  }

  if (!allPrograms || allPrograms.length <= 1) {
    return base;
  }

  const collisions = allPrograms.filter((item) => {
    const itemExplicit = normalizeToken(item.slug);
    let itemBase =
      itemExplicit ||
      CURATED_PROGRAM_SLUGS[item.id] ||
      normalizeToken(item.title) ||
      normalizeToken(item.id) ||
      item.id.toLowerCase();
    if (RESERVED_HUB_SLUGS.has(itemBase)) {
      itemBase = `${itemBase}-track`;
    }
    return itemBase === base;
  });

  if (collisions.length <= 1) {
    return base;
  }

  const suffix = program.id
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 4);
  return suffix ? `${base}-${suffix}` : base;
}

export function getProgramBasePath(
  program: Pick<Program, "id" | "title" | "category" | "subcategory" | "programType">,
  categoryMeta?: Partial<ProgramCategoryMeta> | null
): "/academic-tutoring" | "/courses" {
  return inferProgramType(program, categoryMeta) === "tutoring"
    ? "/academic-tutoring"
    : "/courses";
}

export function getProgramHref(
  program: Pick<Program, "id" | "slug" | "title" | "category" | "subcategory" | "programType">,
  categoryMeta?: Partial<ProgramCategoryMeta> | null,
  allPrograms?: Array<Pick<Program, "id" | "title" | "slug">>
): string {
  const basePath = getProgramBasePath(program, categoryMeta);
  const slug = getProgramSlug(program, allPrograms);
  return `${basePath}/${encodeURIComponent(slug)}`;
}

export interface ResolvedProgramMatch {
  program: Program;
  canonicalSlug: string;
  canonicalBasePath: "/academic-tutoring" | "/courses";
  canonicalHref: string;
  programType: ProgramType;
  needsRedirect: boolean;
}

export function findProgramBySlugOrId(
  programs: Program[],
  categories: ProgramCategoryMeta[],
  rawSlug: string,
  expectedBasePath: "/academic-tutoring" | "/courses"
): ResolvedProgramMatch | null {
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    decoded = rawSlug;
  }
  const normalized = decoded.trim().toLowerCase();
  if (!normalized) return null;

  const catMap = new Map(categories.map((cat) => [cat.id, cat]));

  const buildResult = (program: Program): ResolvedProgramMatch => {
    const meta = catMap.get(program.category);
    const programType = inferProgramType(program, meta);
    const canonicalBasePath =
      programType === "tutoring" ? "/academic-tutoring" : "/courses";
    const canonicalSlug = getProgramSlug(program, programs);
    const canonicalHref = `${canonicalBasePath}/${canonicalSlug}`;
    const needsRedirect =
      canonicalSlug.toLowerCase() !== normalized ||
      canonicalBasePath !== expectedBasePath;

    return {
      program,
      canonicalSlug,
      canonicalBasePath,
      canonicalHref,
      programType,
      needsRedirect,
    };
  };

  for (const item of programs) {
    const slug = getProgramSlug(item, programs);
    if (slug.toLowerCase() === normalized) {
      return buildResult(item);
    }
  }

  for (const item of programs) {
    if (item.id.trim().toLowerCase() === normalized) {
      return buildResult(item);
    }
  }

  return null;
}

/**
 * Shared review matching helper used by both ProgramDetailView (SSR) and ProgramModal.
 */
const REVIEW_STOP_WORDS = new Set([
  "course",
  "courses",
  "program",
  "programs",
  "track",
  "tutoring",
  "classes",
  "class",
  "studies",
  "foundation",
  "basics",
  "short",
  "skills",
  "bootcamp",
  "and",
  "for",
  "the",
  "with",
  "all",
  "levels",
  "level",
  "online",
  "language",
  "languages",
  "exam",
  "prep",
  "preparation",
  "complete",
  "mastery",
  "accelerator",
  "general",
]);

function extractReviewTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !REVIEW_STOP_WORDS.has(word));
}

export function matchReviewsForProgram(
  program: Program,
  reviews: ReviewItem[],
  isTutoringProgram: boolean
): ReviewItem[] {
  if (!reviews.length) return [];

  const programTitleNorm = program.title.toLowerCase().trim();
  const programTokens = extractReviewTokens(
    `${program.title} ${program.subcategory}`
  );

  return reviews.filter((review) => {
    if (!review.isPublished) return false;

    if (review.courseId?.trim()) {
      return review.courseId.trim() === program.id;
    }

    const target = `${review.courseTitle ?? ""} ${review.program ?? ""}`
      .toLowerCase()
      .trim();
    if (!target) return false;

    const isLegacyAcademicReview =
      /\bacademic\s+(tutoring|classes)\b/i.test(target) ||
      /\bo\s*-?\s*levels?\b|\ba\s*-?\s*levels?\b|\bigcse\b|\bgcse\b/i.test(target);
    if (isLegacyAcademicReview && !isTutoringProgram) {
      return false;
    }

    if (programTitleNorm.length >= 4 && target.includes(programTitleNorm)) {
      return true;
    }

    const targetTokenSet = new Set(extractReviewTokens(target));
    return programTokens.some((token) => targetTokenSet.has(token));
  });
}

export interface ProgramSeoEnrichment {
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  heroHeading: string;
  overviewParagraphs: string[];
  examCodes?: string[];
  keyOutcomes: string[];
  teachingLanguages: string;
  faqs: FaqItem[];
}

interface CuratedSeoOverride {
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  heroHeading: string;
  examCodes?: string[];
  overviewParagraphs: string[];
  keyOutcomes: string[];
  faqs: FaqItem[];
}

const CURATED_SEO_CONTENT: Record<string, CuratedSeoOverride> = {
  mathematics: {
    seoTitle: "Online Mathematics Tutoring (IGCSE, O/A & IB)",
    seoDescription:
      "1-on-1 online mathematics tutoring for IGCSE (0580), O Level (4024), A Level (9709), IB & Grades 1–12. English or Urdu instruction with free demo.",
    keywords: [
      "online tutoring mathematics",
      "mathematics online tutoring",
      "online maths tutor IGCSE",
      "O Level A Level maths online tutor",
      "online maths tutoring in Urdu and English",
    ],
    heroHeading: "1-on-1 Online Mathematics Tutoring",
    examCodes: [
      "IGCSE 0580 / 0607",
      "O Level 4024",
      "A Level 9709",
      "Edexcel GCSE",
      "IB AA & AI",
    ],
    overviewParagraphs: [
      "Scholarlink's 1-on-1 online mathematics tutoring builds deep conceptual clarity across Algebra, Geometry, Trigonometry, Calculus, Probability, and Statistics—so students stop memorizing steps and start solving unfamiliar exam questions with confidence.",
      "Every lesson is taught live on an interactive digital whiteboard with worked examples, topical past-paper drills, and clear marking-scheme feedback. Families can choose instruction in English or bilingual Urdu-English across UK, GCC, Canada, and Pakistan timezones.",
    ],
    keyOutcomes: [
      "Step-by-step concept mastery from school fundamentals through A Level Pure Maths & Mechanics",
      "Timed topical past-paper practice aligned to Cambridge, Edexcel, IB, and national marking schemes",
      "Interactive whiteboard recordings & structured weekly homework feedback for parents",
      "Flexible 1-on-1 pacing with bilingual English & Urdu explanation whenever helpful",
    ],
    faqs: [
      {
        question: "Which exam boards do your online mathematics tutors cover?",
        answer:
          "Our mathematics tutors specialize in Cambridge IGCSE (0580 / 0607), O Level (4024), AS & A Level (9709), Edexcel GCSE & IAL, IB Mathematics (AA & AI), US Common Core/AP Calculus, and school grades 1–12.",
      },
      {
        question: "Can my child take online mathematics tutoring in Urdu or English?",
        answer:
          "Yes. Students can study completely in English or request a bilingual tutor who explains tricky algebra, geometry, or calculus concepts clearly in Urdu while keeping all written exam work in English.",
      },
      {
        question: "How does Scholarlink prepare students for IGCSE and O/A Level maths exams?",
        answer:
          "We start with a diagnostic assessment to identify weak topics, follow a structured syllabus plan, and systematically work through examiner reports and recent 5-year past papers under timed conditions.",
      },
      {
        question: "Can we try an online maths class before enrolling?",
        answer:
          "Yes! Every family receives a complimentary 1-on-1 live demo class with a matched mathematics tutor before committing to a monthly schedule.",
      },
    ],
  },
  biology: {
    seoTitle: "Online IGCSE Biology Tutoring (0610, O/A & IB)",
    seoDescription:
      "1-on-1 online IGCSE Biology (0610), O Level (5090), A Level (9700) & IB Biology tutoring with diagrams, past papers & free live demo class.",
    keywords: [
      "online tutoring IGCSE biology",
      "IGCSE biology online tutor",
      "O Level biology online tutoring",
      "A Level biology online tutor",
      "online biology tutoring in English and Urdu",
    ],
    heroHeading: "1-on-1 Online Biology Tutoring",
    examCodes: [
      "IGCSE 0610",
      "O Level 5090",
      "A Level 9700",
      "Edexcel GCSE",
      "IB Biology SL/HL",
    ],
    overviewParagraphs: [
      "Master cell biology, human physiology, genetics, enzymes, ecology, and experimental design with specialist online biology tutors who know exactly what Cambridge, Edexcel, and IB examiners award marks for.",
      "Rather than overwhelming students with passive slides, our 1-on-1 live sessions use labeled visual diagrams, keyword-precision mark-scheme training, and Alternative-to-Practical (ATP) paper drills—available in English or Urdu-supported sessions worldwide.",
    ],
    keyOutcomes: [
      "High-scoring examiner phrasing for structured theory, extended-response, and ATP papers",
      "Clear visual diagram breakdowns for human systems, plant transport, and molecular genetics",
      "Topic-by-topic past-paper practice for IGCSE 0610, O Level 5090, A Level 9700, and IB",
      "Regular parent progress updates and customizable revision timetables before mocks and finals",
    ],
    faqs: [
      {
        question: "Do you offer dedicated online tutoring for IGCSE Biology (0610)?",
        answer:
          "Yes. IGCSE Biology (0610) is one of our core academic tracks, covering Paper 2 (MCQ), Paper 4 (Extended Theory), and Paper 6 (Alternative to Practical) with examiner-aligned mark-scheme phrasing.",
      },
      {
        question: "Do tutors also teach O Level (5090), A Level (9700), and IB Biology?",
        answer:
          "Yes. We match students with subject-qualified biology specialists—including biotechnology and life-science postgraduates—across O Levels, AS/A Levels, GCSE, IB SL/HL, and high-school biology.",
      },
      {
        question: "Are biology tutoring sessions available in Urdu as well as English?",
        answer:
          "Yes. Our tutors can teach fully in English or use Urdu to simplify dense biological processes while ensuring your student writes accurate English exam terminology.",
      },
      {
        question: "How quickly can we start with a free trial demo?",
        answer:
          "Submit a tutor request and our admissions team typically matches you with a vetted biology tutor and schedules your complimentary 1-on-1 trial class within 24 hours.",
      },
    ],
  },
  chemistry: {
    seoTitle: "Online Chemistry Tutoring (IGCSE 0620 & O/A)",
    seoDescription:
      "1-on-1 online chemistry tutoring for stoichiometry, moles, organic chemistry & past papers across IGCSE (0620), O/A Levels, GCSE & IB. Free demo.",
    keywords: [
      "online chemistry tutoring",
      "IGCSE chemistry online tutor",
      "O Level chemistry online tutor",
      "A Level chemistry online tutoring",
      "online organic chemistry tutor",
    ],
    heroHeading: "1-on-1 Online Chemistry Tutoring",
    examCodes: [
      "IGCSE 0620",
      "O Level 5070",
      "A Level 9701",
      "Edexcel GCSE",
      "IB Chemistry SL/HL",
    ],
    overviewParagraphs: [
      "From mole calculations and chemical bonding to electrochemistry and organic reaction pathways, Scholarlink's 1-on-1 online chemistry tutors break complex topics into intuitive, repeatable frameworks.",
      "Sessions combine live whiteboard stoichiometry practice, ATP/practical paper analysis, and structured past-paper drills tailored to your exact exam board and weekly pace.",
    ],
    keyOutcomes: [
      "Confidence in moles, titration numericals, energetics, and equilibrium calculations",
      "Clear visual maps for organic chemistry mechanisms and qualitative salt-analysis tests",
      "Focused preparation for MCQ, structured theory, and Alternative-to-Practical papers",
      "Live 1-on-1 support in English or bilingual Urdu across GCC, UK, Canada, and Pakistan",
    ],
    faqs: [
      {
        question: "Can a tutor help specifically with mole calculations and organic chemistry?",
        answer:
          "Absolutely. Moles, stoichiometry, and organic chemistry are the highest-impact areas we reinforce with step-by-step whiteboard problem sets and past-paper drills.",
      },
      {
        question: "Which chemistry syllabuses do you support?",
        answer:
          "We cover Cambridge IGCSE (0620), O Level (5070), A Level (9701), Edexcel GCSE/IAL, IB SL/HL, AP Chemistry, and middle/high school chemistry.",
      },
      {
        question: "Is a free demo session available before enrolling?",
        answer:
          "Yes, every new student gets a complimentary 1-on-1 live trial session so parents and students can evaluate teaching clarity first.",
      },
    ],
  },
  physics: {
    seoTitle: "Online Physics Tutoring (IGCSE 0625 & O/A)",
    seoDescription:
      "1-on-1 online physics tutoring for IGCSE (0625), O Level (5054), A Level (9702) & IB. Master mechanics, circuits, waves & numericals. Free demo.",
    keywords: [
      "online physics tutoring",
      "IGCSE physics online tutor",
      "O Level A Level physics online tutor",
      "IB physics online tutoring",
    ],
    heroHeading: "1-on-1 Online Physics Tutoring",
    examCodes: [
      "IGCSE 0625",
      "O Level 5054",
      "A Level 9702",
      "Edexcel GCSE",
      "IB Physics SL/HL",
    ],
    overviewParagraphs: [
      "Physics becomes straightforward when concepts come before formulas. Our 1-on-1 online physics tutors walk students through forces, kinematics, electricity, waves, nuclear physics, and graph analysis using real-world intuition and live problem solving.",
      "Every student receives targeted practice on multi-step numericals, unit conversions, and Alternative-to-Practical graph & uncertainty questions to consistently hit A and A* thresholds.",
    ],
    keyOutcomes: [
      "Intuitive understanding of mechanics, circuits, electromagnetism, waves, and thermal physics",
      "Structured formula derivation and multi-step numerical problem-solving habits",
      "Exam-focused graph plotting, error analysis, and past-paper timed practice",
      "Flexible scheduling across UK, UAE, Saudi Arabia, Qatar, Canada, and Pakistan timezones",
    ],
    faqs: [
      {
        question: "How do online physics tutors handle numericals and diagrams?",
        answer:
          "Tutors use an interactive digital whiteboard for vector diagrams, circuit schematics, ray diagrams, and step-by-step equation solving in real time with the student.",
      },
      {
        question: "Which physics boards are supported?",
        answer:
          "Cambridge IGCSE (0625), O Level (5054), AS & A Level (9702), Edexcel, AQA, IB SL/HL, AP Physics, and school Grades 6–12.",
      },
      {
        question: "Can we book a free trial physics class?",
        answer:
          "Yes! Request a free 1-on-1 demo class and test the tutor's style on a topic your student currently finds challenging.",
      },
    ],
  },
  "ai-basics": {
    seoTitle: "Online AI Basics Course for Students",
    seoDescription:
      "Live 1-on-1 & small-group online AI Basics course for students & beginners. Practical AI concepts, prompt workflows & guided projects. Free demo.",
    keywords: [
      "online courses for AI",
      "AI basics online course",
      "online AI course for students",
      "artificial intelligence course for beginners online",
      "learn AI online with live tutor",
    ],
    heroHeading: "AI Basics — Live Online Artificial Intelligence Course",
    overviewParagraphs: [
      "Designed for curious school students, university learners, and beginners, Scholarlink's live AI Basics course demystifies how modern artificial intelligence works—from machine learning logic and large language models to practical productivity workflows and responsible AI ethics.",
      "Instead of pre-recorded videos that students abandon halfway, every class is taught live by a vetted computer science mentor with hands-on demonstrations, guided mini-projects, and a clear downloadable syllabus.",
    ],
    keyOutcomes: [
      "Clear understanding of how AI, machine learning, neural networks, and LLMs work",
      "Hands-on fluency with modern AI tools for study, research, coding, and creative projects",
      "Prompt engineering best practices, verification habits, and ethical AI literacy",
      "Guided capstone mini-project built with live mentor feedback in 6–8 weeks",
    ],
    faqs: [
      {
        question: "Do students need prior coding experience for the AI Basics online course?",
        answer:
          "No prior coding experience is required. AI Basics is designed for beginners and school/college students (ages 11+) who want a structured, practical foundation before moving into Python or Machine Learning.",
      },
      {
        question: "Are the AI classes live or pre-recorded?",
        answer:
          "All Scholarlink AI courses are 100% live (1-on-1 or small interactive groups) with a dedicated instructor so learners can ask questions, share screens, and get direct feedback on projects.",
      },
      {
        question: "What can students take after completing AI Basics?",
        answer:
          "Graduates seamlessly progress into our Python & Java Programming track or Machine Learning Foundation course to build real data and AI models in code.",
      },
    ],
  },
  "machine-learning-foundation": {
    seoTitle: "Machine Learning Foundation Online Course",
    seoDescription:
      "Live mentor-led Machine Learning online course covering supervised & unsupervised models, Python workflows & guided ML mini-projects. Free demo.",
    keywords: [
      "online courses for AI",
      "machine learning online course",
      "online ML course for students",
      "learn machine learning with live mentor",
    ],
    heroHeading: "Machine Learning Foundation — Live Online Course",
    overviewParagraphs: [
      "Take the next step from AI concepts to building real predictive models. Our 12-week Machine Learning Foundation course guides learners through data preprocessing, regression, classification, clustering, model evaluation, and hands-on Python mini-projects.",
      "Taught live in 1-on-1 or small-group sessions by experienced computer science mentors, learners gain portfolio-ready practical skills instead of isolated theory.",
    ],
    keyOutcomes: [
      "Practical workflow from raw dataset cleaning to training and evaluating ML models",
      "Core supervised (regression, classification) and unsupervised (clustering) algorithms",
      "Hands-on guided Python projects with live code reviews and troubleshooting",
      "Clear readiness for university computer science, data science, or advanced AI tracks",
    ],
    faqs: [
      {
        question: "What prerequisites are recommended for Machine Learning Foundation?",
        answer:
          "Basic familiarity with programming (especially Python fundamentals) is recommended. Complete beginners can start with our AI Basics or Python Programming track first.",
      },
      {
        question: "Will students build real projects during this 12-week online course?",
        answer:
          "Yes. Students build guided mini-projects across real datasets—cleaning data, training models, evaluating accuracy, and explaining their results.",
      },
    ],
  },
  english: {
    seoTitle: "Online English Tutoring — Writing & Literature",
    seoDescription:
      "1-on-1 online English tutoring for IGCSE, O/A Levels, IB, grammar, essay writing & literature analysis. Flexible global timings & free trial demo.",
    keywords: [
      "online tutoring English",
      "English online tutor",
      "IGCSE English online tutoring",
      "online English writing and literature tutor",
    ],
    heroHeading: "1-on-1 Online English Tutoring",
    examCodes: [
      "IGCSE 0500 / 0510",
      "O Level 1123",
      "GCSE English",
      "IB Language & Literature",
    ],
    overviewParagraphs: [
      "Strong English writing and comprehension elevate performance across every school subject. Our 1-on-1 online English tutors coach grammar precision, directed & narrative writing, reading inference, and literary analysis tailored to your child's grade and curriculum.",
      "Whether a learner needs foundational grammar confidence, bilingual support transitioning into an English-medium international school, or top grades in IGCSE/GCSE English, every lesson includes live writing feedback.",
    ],
    keyOutcomes: [
      "Structured essay planning, persuasive writing, and summary-writing techniques",
      "Stronger grammar, vocabulary precision, and critical reading comprehension",
      "Exam-ready training for IGCSE First/Second Language, O Level 1123, and GCSE",
      "Personalized weekly writing review with constructive line-by-line mentor feedback",
    ],
    faqs: [
      {
        question: "Do you teach both English Language and English Literature online?",
        answer:
          "Yes. Our English specialists coach reading comprehension, creative & formal writing, grammar fluency, and exam-board English Literature texts.",
      },
      {
        question: "Can my child learn English online if their first language is Urdu or Arabic?",
        answer:
          "Yes. We match bilingual learners with patient English tutors experienced in helping GCC, UK, Canada, and Pakistan students build natural reading, writing, and speaking fluency.",
      },
    ],
  },
  "urdu-language": {
    seoTitle: "Online Urdu Tutoring — Reading, Writing & IGCSE",
    seoDescription:
      "Live 1-on-1 online Urdu tutoring for overseas families (UK, GCC, Canada) & O Level / IGCSE Urdu exams. Build reading, writing & spoken fluency.",
    keywords: [
      "online tutoring in Urdu",
      "online Urdu tutor",
      "Urdu language online classes",
      "O Level IGCSE Urdu online tutor",
    ],
    heroHeading: "1-on-1 Online Urdu Language Course & Tutoring",
    examCodes: ["O Level Urdu 3247 / 3248", "IGCSE Urdu 0539", "GCSE Urdu"],
    overviewParagraphs: [
      "Build confident Urdu reading, writing, grammar, and spoken fluency with native online Urdu tutors—ideal for overseas families in the UK, UAE, Saudi Arabia, Qatar, and Canada as well as students preparing for Cambridge O Level, IGCSE, or GCSE Urdu.",
      "Lessons are tailored to the learner's starting level, from beginner Urdu script (Qaida & reading fluency) to structured comprehension, translation, and essay writing.",
    ],
    keyOutcomes: [
      "Fluent Urdu reading, Nastaliq writing confidence, and everyday spoken conversation",
      "Structured exam prep for Cambridge O Level (3247/3248), IGCSE (0539), and GCSE Urdu",
      "Engaging, culturally rooted lessons for children growing up abroad",
      "1-on-1 live pacing with clear weekly progress updates for parents",
    ],
    faqs: [
      {
        question: "Is this course suitable for children living in the UK, GCC, or Canada?",
        answer:
          "Yes! Many of our online Urdu learners are diaspora students in the UK, UAE, Saudi Arabia, and Canada building conversational confidence, reading skills, or preparing for GCSE/IGCSE Urdu.",
      },
      {
        question: "Do you also offer other academic subjects taught in Urdu?",
        answer:
          "Yes — visit our Online Tutoring in Urdu hub (/academic-tutoring/urdu-medium) for Maths, Science, Physics, Chemistry, Biology, and school subjects explained in Urdu.",
      },
    ],
  },
  "ielts-preparation": {
    seoTitle: "Online IELTS Preparation Course (1-on-1 Live)",
    seoDescription:
      "Band-focused 1-on-1 online IELTS preparation for Academic & General Training with Speaking mock interviews, Writing scoring & Reading drills.",
    keywords: [
      "online IELTS preparation course",
      "IELTS online tutor",
      "1-on-1 IELTS coaching online",
      "IELTS speaking and writing tutor",
    ],
    heroHeading: "Online IELTS Preparation Course",
    overviewParagraphs: [
      "Target Band 7.0+ with structured, live 1-on-1 online IELTS coaching across all four modules: Listening, Reading, Writing (Task 1 & Task 2), and live Speaking mock interviews.",
      "Your instructor grades essays against official IELTS band descriptors (Task Achievement, Coherence, Lexical Resource, Grammar) so you fix the exact habits holding back your score.",
    ],
    keyOutcomes: [
      "Line-by-line IELTS Writing Task 1 & Task 2 evaluation using official band rubrics",
      "Timed Reading skimming/scanning frameworks and Listening accuracy drills",
      "Realistic 1-on-1 Speaking mock interviews with fluency and pronunciation coaching",
      "Full diagnostic assessment and customized 8–10 week study schedule",
    ],
    faqs: [
      {
        question: "Do you cover both IELTS Academic and IELTS General Training?",
        answer:
          "Yes. Your study plan, writing tasks, and reading passages are matched directly to whether you are taking IELTS Academic (university admissions) or General Training (immigration/work).",
      },
      {
        question: "How long does the online IELTS preparation course take?",
        answer:
          "Most learners complete our structured track in 8–10 weeks, with accelerated 4-week intensive plans available for upcoming test dates.",
      },
    ],
  },
  "nazra-quran": {
    seoTitle: "Online Nazra Quran & Tajweed Classes (1-on-1)",
    seoDescription:
      "1-on-1 online Nazra Quran & Tajweed classes with vetted male & female tutors. Noorani Qaida, fluent recitation & flexible timings. Free demo.",
    keywords: [
      "online Quran classes",
      "online Nazra Quran tutor",
      "online Tajweed classes for kids",
      "female online Quran tutor",
    ],
    heroHeading: "1-on-1 Online Nazra Quran & Tajweed Classes",
    overviewParagraphs: [
      "Learn fluent Quran recitation with authentic Tajweed rules in patient, encouraging 1-on-1 live classes led by qualified male and female Quran instructors.",
      "Ideal for children starting from Noorani Qaida as well as adults refining Makharij and recitation fluency across UK, GCC, Canada, US, and Pakistan timezones.",
    ],
    keyOutcomes: [
      "Accurate Makharij (pronunciation points) and practical Tajweed application from day one",
      "Patient, structured progression from Noorani Qaida to fluent Nazra Quran recitation",
      "Choice of vetted male or female Quran instructors speaking Urdu, English, and Arabic",
      "Consistent daily/weekly schedules with clear parent progress check-ins",
    ],
    faqs: [
      {
        question: "Are female Quran tutors available for children and sisters?",
        answer:
          "Yes. Scholarlink has vetted male and female Quran instructors so families can choose the tutor they are most comfortable with.",
      },
      {
        question: "What languages do your Quran tutors speak?",
        answer:
          "Our Quran instructors teach in English, Urdu, and Arabic, making lessons clear and engaging for learners worldwide.",
      },
    ],
  },
};

export function buildProgramSeoEnrichment(
  program: Program,
  categoryMeta?: Partial<ProgramCategoryMeta> | null
): ProgramSeoEnrichment {
  const slug = getProgramSlug(program);
  const curated = CURATED_SEO_CONTENT[slug];
  const isTutoring = inferProgramType(program, categoryMeta) === "tutoring";
  const curricula = inferProgramCurricula(program, categoryMeta);
  const boardsSummary = formatProgramBoardsSummary(curricula);
  const schedule = isTutoring
    ? formatTutoringSchedule(program.duration)
    : program.duration?.trim() || "Flexible weekly schedule";
  const format =
    program.classFormat?.trim() ||
    (isTutoring ? "1-on-1 Live Online" : "1-on-1 & Small Group Live");

  if (curated) {
    return {
      seoTitle: program.seoTitle?.trim() || curated.seoTitle,
      seoDescription: program.seoDescription?.trim() || curated.seoDescription,
      keywords: curated.keywords,
      heroHeading: curated.heroHeading,
      examCodes: curated.examCodes,
      overviewParagraphs: curated.overviewParagraphs,
      keyOutcomes:
        program.highlights && program.highlights.length > 0
          ? program.highlights
          : curated.keyOutcomes,
      teachingLanguages: "English & Urdu (Arabic for Quran tracks)",
      faqs: curated.faqs,
    };
  }

  const categoryTitle = categoryMeta?.title || (isTutoring ? "Academic Tutoring" : "Online Courses");
  const cleanTitle = program.title.trim();

  const seoTitle =
    program.seoTitle?.trim() ||
    (isTutoring
      ? `Online ${cleanTitle} Tutoring (1-on-1 Live)`
      : `${cleanTitle} — Online Course`);

  const rawSeoDescription =
    program.seoDescription?.trim() ||
    (isTutoring
      ? `1-on-1 online ${cleanTitle} tutoring (${boardsSummary}) in English & Urdu across UK, GCC, Canada & Pakistan. Book a free live demo.`
      : `${program.description} Live online ${cleanTitle} (${schedule}, ${format}) with Scholarlink mentors. Book a free demo.`);
  const seoDescription =
    rawSeoDescription.length > 158
      ? `${rawSeoDescription.slice(0, 155).trimEnd()}...`
      : rawSeoDescription;

  const overviewParagraphs = isTutoring
    ? [
        `${program.description} Scholarlink delivers personalized 1-on-1 online ${cleanTitle} tutoring designed around each student's school syllabus, exam board (${boardsSummary}), and learning speed.`,
        `Every session runs live with interactive explanations, structured practice questions, and regular parent updates. Classes are available in English and bilingual Urdu-English across GCC, UK, Canada, and Pakistan timezones.`,
      ]
    : [
        `${program.description} As part of Scholarlink's ${categoryTitle} track, ${cleanTitle} is taught live (${format}) so learners receive direct mentor guidance instead of passive pre-recorded videos.`,
        `Designed for ${program.targetAudience?.trim() || `${program.level} learners`}, the curriculum progresses across ${schedule} with practical assignments, clear milestones, and flexible global scheduling.`,
      ];

  const keyOutcomes =
    program.highlights && program.highlights.length > 0
      ? program.highlights
      : isTutoring
        ? [
            `Dedicated 1-on-1 live ${cleanTitle} mentorship matched to ${boardsSummary}`,
            "Concept-first lessons paired with topical past papers and structured feedback",
            "Flexible weekly timings across UK, GCC, Canada, and Pakistan timezones",
            "Available in English or bilingual Urdu-English explanation with a free trial demo",
          ]
        : [
            `Structured ${schedule} roadmap tailored for ${program.level} learners`,
            `Live interactive ${format} instruction with hands-on practice and feedback`,
            "Clear milestones, mentor Q&A, and flexible international scheduling",
            "Complimentary trial demo session before full enrollment",
          ];

  const faqs: FaqItem[] = isTutoring
    ? [
        {
          question: `Who is Scholarlink's online ${cleanTitle} tutoring designed for?`,
          answer: `It is tailored for school and college students studying ${cleanTitle} across ${boardsSummary}, whether they need foundational concept clarity, homework support, or intensive exam preparation.`,
        },
        {
          question: `Can we choose English or Urdu-medium explanation for ${cleanTitle}?`,
          answer: `Yes. Families can request full English instruction or bilingual Urdu-English explanations while keeping all written notes and exam practice aligned to international standards.`,
        },
        {
          question: `How does the free trial demo class work?`,
          answer: `Submit a quick 60-second request on our site, and our academic team matches a vetted ${cleanTitle} specialist and schedules a complimentary 1-on-1 live trial session.`,
        },
      ]
    : [
        {
          question: `How is the ${cleanTitle} online course delivered?`,
          answer: `All sessions are taught 100% live (${format}) over ${schedule}, giving learners direct interaction, screen-sharing feedback, and structured practice with a qualified instructor.`,
        },
        {
          question: `What skill level or prerequisites are needed for ${cleanTitle}?`,
          answer: program.prerequisites?.trim()
            ? `This course is built for ${program.level} learners. Recommended prerequisite: ${program.prerequisites.trim()}.`
            : `This course welcomes ${program.level} learners with no advanced prerequisites—your mentor adapts the starting pace to your background.`,
        },
        {
          question: `Can I attend a free demo before enrolling in ${cleanTitle}?`,
          answer: `Yes. Book a free trial demo session to meet your instructor, review the course roadmap, and choose a weekly schedule that fits your timezone.`,
        },
      ];

  return {
    seoTitle,
    seoDescription: seoDescription.slice(0, 160),
    keywords: [
      `online ${cleanTitle.toLowerCase()}`,
      isTutoring
        ? `${cleanTitle.toLowerCase()} online tutor`
        : `${cleanTitle.toLowerCase()} online course`,
      `Scholarlink ${cleanTitle}`,
      "online tutoring",
      "online courses",
    ],
    heroHeading: isTutoring
      ? `1-on-1 Online ${cleanTitle} Tutoring`
      : `${cleanTitle} — Live Online Course`,
    overviewParagraphs,
    keyOutcomes,
    teachingLanguages: "English & Urdu (Arabic for Quran tracks)",
    faqs,
  };
}
