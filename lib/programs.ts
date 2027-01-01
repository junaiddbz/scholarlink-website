export type ProgramCategory = string;

export type ProgramType = "tutoring" | "course";

export const ALL_BOARDS_TAG = "All Boards & Levels";

export const CURRICULUM_TAG_OPTIONS: string[] = [
  "O-Level",
  "IGCSE / GCSE",
  "A-Level",
  "IB",
  "School (Grades 1–12)",
  "College / University",
];

export type CategoryColorTheme =
  | "blue"
  | "amber"
  | "emerald"
  | "indigo"
  | "rose"
  | "violet"
  | "teal"
  | "slate";

export type ProgramIconKey =
  | "book"
  | "brain"
  | "graduation"
  | "code"
  | "laptop"
  | "bot"
  | "chart"
  | "video"
  | "image"
  | "calculator"
  | "flask"
  | "atom"
  | "dna"
  | "languages"
  | "landmark"
  | "globe"
  | "palette"
  | "pen"
  | "briefcase"
  | "award";

export type CustomFieldIconKey =
  | "check"
  | "award"
  | "book"
  | "calendar"
  | "clock"
  | "file"
  | "globe"
  | "graduation"
  | "target"
  | "users";

export const VALID_CUSTOM_FIELD_ICON_KEYS = new Set<CustomFieldIconKey>([
  "check",
  "award",
  "book",
  "calendar",
  "clock",
  "file",
  "globe",
  "graduation",
  "target",
  "users",
]);

export interface ProgramCustomField {
  label: string;
  value: string;
  icon?: CustomFieldIconKey;
}

export interface Program {
  id: string;
  slug?: string;
  seoTitle?: string;
  seoDescription?: string;
  title: string;
  description: string;
  level: string;
  category: ProgramCategory;
  subcategory: string;
  programType?: ProgramType;
  curricula?: string[];
  icon: ProgramIconKey;
  link: string;
  duration?: string;
  prerequisites?: string;
  classFormat?: string;
  targetAudience?: string;
  customFields?: ProgramCustomField[];
  /** Optional up to 2 spec keys to preview on the outer ProgramCard (empty = Auto defaults) */
  cardPreviewSpecs?: string[];
  highlights?: string[];
  tutorIds?: string[];
  /** Legacy optional field retained only for Firestore schema compatibility */
  isFeatured?: boolean;
  sortOrder?: number;
  planPdfUrl?: string;
  planPdfPublicId?: string;
  planPdfName?: string;
  planPdfSizeBytes?: number;
  planPdfLabel?: string;
  isDraft?: boolean;
  isArchived?: boolean;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string | null;
}

export interface ProgramCategoryMeta {
  id: string;
  title: string;
  description: string;
  badgeClassName: string;
  programType?: ProgramType;
  icon?: ProgramIconKey;
  colorTheme?: CategoryColorTheme;
  sortOrder?: number;
  isDraft?: boolean;
  isArchived?: boolean;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string | null;
}

export const DEFAULT_PRIMARY_WA_NUMBER = "923310207775";
export const DEFAULT_SECONDARY_WA_NUMBER = "923235893245";

const PRIMARY_WA = `https://wa.me/${DEFAULT_PRIMARY_WA_NUMBER}?text=Hello%20Scholarlink,%20I%20am%20interested%20in%20this%20program.`;
const SECONDARY_WA = `https://wa.me/${DEFAULT_SECONDARY_WA_NUMBER}?text=Hello%20Scholarlink,%20I%20am%20interested%20in%20this%20program.`;

export function normalizeToken(value?: string | null): string {
  if (!value) {
    return "";
  }

  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function extractWhatsappDigits(link?: string | null): string {
  const match = link?.match(/wa\.me\/(\d{7,16})/);
  return match?.[1] ?? DEFAULT_PRIMARY_WA_NUMBER;
}

export function buildDefaultProgramWhatsappLink(number?: string | null): string {
  const digits = (number ?? "").replace(/\D/g, "") || DEFAULT_PRIMARY_WA_NUMBER;
  return `https://wa.me/${digits}?text=Hello%20Scholarlink,%20I%20am%20interested%20in%20this%20program.`;
}

export function buildProgramWhatsappLink(
  program: Pick<Program, "title" | "link">,
  categoryTitle?: string
): string {
  const digits = extractWhatsappDigits(program.link);
  const suffix = categoryTitle ? ` (${categoryTitle})` : "";
  const message = `Hello Scholarlink, I would like to inquire about ${program.title}${suffix}.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatFileSize(bytes?: number | null): string | null {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return null;
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${Math.round(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 10 ? 0 : 1)} MB`;
}

export function sanitizeProgramCustomFields(
  fields?: ProgramCustomField[] | null
): ProgramCustomField[] | undefined {
  if (!Array.isArray(fields)) {
    return undefined;
  }
  const cleaned = fields
    .map((item): ProgramCustomField | null => {
      const label =
        typeof item?.label === "string" ? item.label.trim().slice(0, 60) : "";
      const value =
        typeof item?.value === "string" ? item.value.trim().slice(0, 140) : "";
      if (!label || !value) {
        return null;
      }
      const icon =
        typeof item?.icon === "string" &&
        VALID_CUSTOM_FIELD_ICON_KEYS.has(item.icon as CustomFieldIconKey)
          ? (item.icon as CustomFieldIconKey)
          : undefined;
      return icon ? { label, value, icon } : { label, value };
    })
    .filter((item): item is ProgramCustomField => item !== null)
    .slice(0, 12);

  return cleaned.length > 0 ? cleaned : undefined;
}

export function sanitizeCardPreviewSpecs(
  specs?: string[] | null
): string[] | undefined {
  if (!Array.isArray(specs)) {
    return undefined;
  }
  const unique = Array.from(
    new Set(
      specs
        .map((item) => (typeof item === "string" ? item.trim().slice(0, 80) : ""))
        .filter((item) => item.length > 0)
    )
  ).slice(0, 2);

  return unique.length > 0 ? unique : undefined;
}

export type ProgramPreviewSpecIcon =
  | "boards"
  | "level"
  | "duration"
  | "format"
  | "audience"
  | "custom";

export interface ProgramPreviewSpecOption {
  key: string;
  label: string;
  text: string;
  icon: ProgramPreviewSpecIcon;
  customIcon?: CustomFieldIconKey;
}

export function buildAvailableProgramPreviewSpecs(
  program: Pick<
    Program,
    | "id"
    | "title"
    | "category"
    | "subcategory"
    | "programType"
    | "curricula"
    | "level"
    | "duration"
    | "classFormat"
    | "targetAudience"
    | "customFields"
  >,
  categoryMeta?: Partial<ProgramCategoryMeta> | null
): ProgramPreviewSpecOption[] {
  const isTutoring = inferProgramType(program, categoryMeta) === "tutoring";
  const curricula = inferProgramCurricula(program, categoryMeta);
  const options: ProgramPreviewSpecOption[] = [];

  if (isTutoring) {
    options.push({
      key: "boards",
      label: "Boards & Levels",
      text: formatProgramBoardsSummary(curricula),
      icon: "boards",
    });
  } else {
    options.push({
      key: "level",
      label: "Skill Level",
      text: program.level?.trim() || "All Levels",
      icon: "level",
    });
  }

  options.push({
    key: "duration",
    label: isTutoring ? "Schedule" : "Course Duration",
    text: isTutoring
      ? formatTutoringSchedule(program.duration)
      : program.duration?.trim() || "Flexible pace",
    icon: "duration",
  });

  options.push({
    key: "format",
    label: "Class Format",
    text:
      program.classFormat?.trim() ||
      (isTutoring ? "1-on-1 Live" : "1-on-1 & Group"),
    icon: "format",
  });

  if (program.targetAudience?.trim()) {
    options.push({
      key: "audience",
      label: "Ideal For",
      text: program.targetAudience.trim(),
      icon: "audience",
    });
  }

  const seenCustom = new Set<string>();
  for (const field of program.customFields ?? []) {
    const label = field.label?.trim();
    const value = field.value?.trim();
    if (!label || !value) continue;
    const key = `custom:${label}`;
    if (seenCustom.has(key)) continue;
    seenCustom.add(key);
    options.push({
      key,
      label,
      text: value.length <= 10 ? `${label}: ${value}` : value,
      icon: "custom",
      customIcon: field.icon,
    });
  }

  return options;
}

export function resolveProgramPreviewSpecs(
  program: Pick<
    Program,
    | "id"
    | "title"
    | "category"
    | "subcategory"
    | "programType"
    | "curricula"
    | "level"
    | "duration"
    | "classFormat"
    | "targetAudience"
    | "customFields"
    | "cardPreviewSpecs"
  >,
  categoryMeta?: Partial<ProgramCategoryMeta> | null
): ProgramPreviewSpecOption[] {
  const available = buildAvailableProgramPreviewSpecs(program, categoryMeta);
  const byKey = new Map(available.map((opt) => [opt.key, opt]));

  const requested = sanitizeCardPreviewSpecs(program.cardPreviewSpecs);
  if (requested && requested.length > 0) {
    const matched = requested
      .map((key) => byKey.get(key))
      .filter((item): item is ProgramPreviewSpecOption => Boolean(item))
      .slice(0, 2);
    if (matched.length > 0) {
      return matched;
    }
  }

  const isTutoring = inferProgramType(program, categoryMeta) === "tutoring";
  const defaultKeys = isTutoring ? ["boards", "duration"] : ["duration", "format"];
  return defaultKeys
    .map((key) => byKey.get(key))
    .filter((item): item is ProgramPreviewSpecOption => Boolean(item));
}

export function sanitizeStringList(
  items?: string[] | null,
  maxItems = 8,
  maxLength = 180
): string[] | undefined {
  if (!Array.isArray(items)) {
    return undefined;
  }
  const cleaned = items
    .map((item) => (typeof item === "string" ? item.trim().slice(0, maxLength) : ""))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);

  return cleaned.length > 0 ? cleaned : undefined;
}

export function inferCategoryProgramType(
  category?: Partial<ProgramCategoryMeta> | null
): ProgramType {
  if (category?.programType === "tutoring" || category?.programType === "course") {
    return category.programType;
  }
  const id = (category?.id ?? "").toLowerCase().trim();
  const title = (category?.title ?? "").toLowerCase();

  if (
    id === "academic" ||
    title.includes("academic") ||
    title.includes("tutoring")
  ) {
    return "tutoring";
  }

  return "course";
}

export function inferProgramType(
  program: Pick<Program, "id" | "title" | "category" | "subcategory" | "programType">,
  categoryMeta?: Partial<ProgramCategoryMeta> | null
): ProgramType {
  if (program.programType === "tutoring" || program.programType === "course") {
    return program.programType;
  }

  if (
    categoryMeta?.programType === "tutoring" ||
    categoryMeta?.programType === "course"
  ) {
    return categoryMeta.programType;
  }

  const catId = (program.category ?? "").toLowerCase().trim();
  const catTitle = (categoryMeta?.title ?? "").toLowerCase();

  if (
    catId === "academic" ||
    catTitle.includes("academic") ||
    catTitle.includes("tutoring")
  ) {
    return "tutoring";
  }

  return "course";
}

export function inferProgramCurricula(
  program: Pick<
    Program,
    "id" | "title" | "category" | "subcategory" | "programType" | "curricula"
  >,
  categoryMeta?: Partial<ProgramCategoryMeta> | null
): string[] {
  if (Array.isArray(program.curricula) && program.curricula.length > 0) {
    return program.curricula;
  }

  if (inferProgramType(program, categoryMeta) !== "tutoring") {
    return [];
  }

  return [ALL_BOARDS_TAG];
}

export function formatProgramBoardsSummary(curricula: string[]): string {
  if (!curricula.length) {
    return ALL_BOARDS_TAG;
  }
  const hasAllTag = curricula.some((item) =>
    item.toLowerCase().includes("all boards")
  );
  if (hasAllTag || curricula.length >= CURRICULUM_TAG_OPTIONS.length) {
    return ALL_BOARDS_TAG;
  }
  return curricula.join(" · ");
}

export function formatTutoringSchedule(duration?: string | null): string {
  const cleaned = duration?.trim() ?? "";
  if (!cleaned || cleaned.toLowerCase() === "ongoing support") {
    return "Flexible Weekly Schedule";
  }
  return cleaned;
}

export const PROGRAM_CATEGORIES: ProgramCategoryMeta[] = [
  {
    id: "academic",
    title: "Academic Tutoring",
    description:
      "Maths, Triple Science, and Humanities support across all levels.",
    badgeClassName:
      "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-1 dark:ring-blue-400/25",
    icon: "graduation",
    colorTheme: "blue",
    sortOrder: 0,
  },
  {
    id: "language",
    title: "Language Courses",
    description:
      "English, Arabic, Urdu, IELTS, and writing-focused language development.",
    badgeClassName:
      "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-1 dark:ring-amber-400/25",
    icon: "languages",
    colorTheme: "amber",
    sortOrder: 1,
  },
  {
    id: "quran",
    title: "Quran Courses",
    description: "Nazra, Hifz, Tarjama, and Tafseer for children and adults.",
    badgeClassName:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-400/25",
    icon: "book",
    colorTheme: "emerald",
    sortOrder: 2,
  },
  {
    id: "computer",
    title: "Computer Courses",
    description:
      "Job-ready digital skills from Office Automation to ML foundations.",
    badgeClassName:
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-1 dark:ring-indigo-400/25",
    icon: "laptop",
    colorTheme: "indigo",
    sortOrder: 3,
  },
  {
    id: "media",
    title: "Video & Photo Editing",
    description: "Creative production tracks for social, freelance, and business use.",
    badgeClassName:
      "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-1 dark:ring-rose-400/25",
    icon: "video",
    colorTheme: "rose",
    sortOrder: 4,
  },
];

export const PROGRAMS: Program[] = [
  {
    id: "quran-nazra",
    title: "Nazra Quran",
    description:
      "Letter recognition, fluent recitation, and confidence building with guided practice.",
    level: "All Levels",
    category: "quran",
    subcategory: "Recitation",
    icon: "book",
    duration: "Flexible batches",
    classFormat: "1-on-1 Live",
    link: PRIMARY_WA,
  },
  {
    id: "quran-hifz",
    title: "Hifz Program",
    description:
      "Structured memorization plans with daily revision cycles and progress tracking.",
    level: "All Levels",
    category: "quran",
    subcategory: "Memorization",
    icon: "brain",
    duration: "Long-term track",
    classFormat: "1-on-1 Live",
    link: PRIMARY_WA,
  },
  {
    id: "quran-tarjama",
    title: "Tarjama ul Quran",
    description:
      "Word-by-word and thematic translation sessions for practical understanding.",
    level: "All Levels",
    category: "quran",
    subcategory: "Translation",
    icon: "graduation",
    duration: "12-week module",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "quran-tafseer",
    title: "Tafseer Studies",
    description:
      "Contextual interpretation with authentic references and guided discussion.",
    level: "Intermediate to Advanced",
    category: "quran",
    subcategory: "Interpretation",
    icon: "book",
    prerequisites: "Basic Quran reading",
    duration: "16-week module",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "computer-office-automation",
    title: "MS Office And Office Automation",
    description:
      "Hands-on Microsoft Office and productivity workflows for study and work.",
    level: "Beginner to Intermediate",
    category: "computer",
    subcategory: "Productivity",
    icon: "laptop",
    duration: "8-10 weeks",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "computer-intro-programming",
    title: "IT Essentials",
    description:
      "Build practical digital confidence with foundational computer operations and essential IT skills.",
    level: "Beginner",
    category: "computer",
    subcategory: "IT Fundamentals",
    icon: "code",
    duration: "10-12 weeks",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "computer-programming-languages",
    title: "Programming Languages (Python And Java)",
    description:
      "Learn coding fundamentals and build practical projects in beginner-friendly Python and Java pathways.",
    level: "Beginner to Intermediate",
    category: "computer",
    subcategory: "Programming",
    icon: "code",
    duration: "10-14 weeks",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "computer-ai-basic",
    title: "AI Basics",
    description:
      "Understand AI concepts, practical tools, and responsible AI fundamentals.",
    level: "Beginner to Intermediate",
    category: "computer",
    subcategory: "Artificial Intelligence",
    icon: "bot",
    duration: "6-8 weeks",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "computer-ml-foundation",
    title: "Machine Learning Foundation",
    description:
      "Learn supervised and unsupervised models with guided mini-projects.",
    level: "Intermediate",
    category: "computer",
    subcategory: "Machine Learning",
    icon: "chart",
    prerequisites: "Basic programming",
    duration: "12 weeks",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "computer-robotics-foundation",
    title: "Robotics Foundation",
    description:
      "Understand robotics basics, sensors, and control logic through guided project-based learning.",
    level: "Beginner to Intermediate",
    category: "computer",
    subcategory: "Applied Automation",
    icon: "bot",
    duration: "8-12 weeks",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "computer-freelancing-skills",
    title: "Freelancing Skills Bootcamp",
    description:
      "Learn profile setup, client communication, gig strategy, and delivery workflows for online freelancing.",
    level: "Beginner",
    category: "computer",
    subcategory: "Career Skills",
    icon: "briefcase",
    duration: "6-8 weeks",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "media-video-editing",
    title: "Video Editing And Animation",
    description:
      "Edit professional reels and animated visual content using modern storytelling workflows.",
    level: "Beginner to Advanced",
    category: "media",
    subcategory: "Video Production",
    icon: "video",
    duration: "8-12 weeks",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "media-photo-editing",
    title: "Graphic Designing (Canva And Adobe)",
    description:
      "Create social and branding designs using Canva and Adobe-based workflows.",
    level: "Beginner to Advanced",
    category: "media",
    subcategory: "Design",
    icon: "palette",
    duration: "8-10 weeks",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "media-digital-marketing",
    title: "Digital Marketing",
    description:
      "Learn social media strategy, campaign planning, and practical growth tactics for digital platforms.",
    level: "Beginner to Intermediate",
    category: "media",
    subcategory: "Marketing",
    icon: "chart",
    duration: "8-10 weeks",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "academic-maths",
    title: "Mathematics Tutoring",
    description:
      "Concept clarity and exam mastery for Algebra, Geometry, and advanced problem solving.",
    level: "All Levels",
    category: "academic",
    subcategory: "Maths",
    icon: "calculator",
    duration: "Ongoing support",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "academic-triple-science",
    title: "Triple Science Track",
    description:
      "Integrated Biology, Chemistry, and Physics preparation for school and board exams.",
    level: "All Levels",
    category: "academic",
    subcategory: "Science",
    icon: "flask",
    duration: "Ongoing support",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "academic-biology",
    title: "Biology",
    description:
      "Theory, diagrams, and exam strategies with topic-wise reinforcement.",
    level: "All Levels",
    category: "academic",
    subcategory: "Science",
    icon: "dna",
    duration: "Ongoing support",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "academic-chemistry",
    title: "Chemistry",
    description:
      "Numericals, reactions, and conceptual strengthening for confident performance.",
    level: "All Levels",
    category: "academic",
    subcategory: "Science",
    icon: "atom",
    duration: "Ongoing support",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "academic-physics",
    title: "Physics",
    description:
      "Core principles, derivations, and practical problem-solving practice.",
    level: "All Levels",
    category: "academic",
    subcategory: "Science",
    icon: "flask",
    duration: "Ongoing support",
    classFormat: "1-on-1 & Small Group",
    link: PRIMARY_WA,
  },
  {
    id: "academic-english",
    title: "English",
    description:
      "Language fluency, writing skills, and literature preparation across curriculums.",
    level: "All Levels",
    category: "language",
    subcategory: "Language",
    icon: "languages",
    duration: "Ongoing support",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "academic-ielts",
    title: "IELTS Preparation",
    description:
      "Band-focused preparation for reading, writing, listening, and speaking with mock testing.",
    level: "Intermediate to Advanced",
    category: "language",
    subcategory: "Exam Prep",
    icon: "languages",
    duration: "8-10 weeks",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "academic-spoken-english",
    title: "Spoken English",
    description:
      "Fluency and confidence development through guided conversation and real-life scenarios.",
    level: "Beginner to Advanced",
    category: "language",
    subcategory: "Language",
    icon: "languages",
    duration: "6-8 weeks",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "language-arabic",
    title: "Arabic Language",
    description:
      "Build foundational to intermediate Arabic reading, vocabulary, and conversation skills.",
    level: "Beginner to Intermediate",
    category: "language",
    subcategory: "Language",
    icon: "globe",
    duration: "10-12 weeks",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "language-urdu",
    title: "Urdu Language",
    description:
      "Improve Urdu reading, writing, and spoken communication for academic and daily use.",
    level: "All Levels",
    category: "language",
    subcategory: "Language",
    icon: "languages",
    duration: "8-10 weeks",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "language-creative-writing",
    title: "Creative Writing Short Course",
    description:
      "Develop storytelling, structure, and expression through practical guided writing exercises.",
    level: "Beginner to Intermediate",
    category: "language",
    subcategory: "Writing",
    icon: "pen",
    duration: "4-6 weeks",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
  {
    id: "academic-humanities",
    title: "Humanities",
    description:
      "History, social sciences, and analytical writing for strong academic outcomes.",
    level: "All Levels",
    category: "academic",
    subcategory: "Humanities",
    icon: "landmark",
    duration: "Ongoing support",
    classFormat: "1-on-1 & Small Group",
    link: SECONDARY_WA,
  },
];

export function getProgramsByCategory(category: ProgramCategory): Program[] {
  return PROGRAMS.filter((program) => program.category === category);
}
