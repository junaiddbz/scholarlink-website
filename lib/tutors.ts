export type TutorGroup = "academy-head" | "general-faculty";
export type TutorGender = "male" | "female";
export type TutorTeachingMode = "Online" | "Hybrid" | "In-person";
export type TutorContactPreference = "whatsapp" | "email" | "admin-desk";

export interface TutorCvImage {
  url: string;
  publicId?: string | null;
  label?: string | null;
}

export interface TutorEducationEntry {
  title: string;
  institution?: string | null;
  year?: string | null;
}

export interface TutorCustomHighlight {
  label: string;
  value: string;
}

export interface TutorSocialLinks {
  linkedin?: string | null;
  portfolio?: string | null;
}

export interface TutorMember {
  id: string;
  slug?: string | null;
  name: string | null;
  role: string | null;
  degree: string | null;
  gender: TutorGender;
  // Managed via admin database; null falls back to gender placeholder.
  image: string | null;
  phone: string | null;
  email?: string | null;
  bio?: string | null;
  expertise?: string[] | null;
  experienceYears?: number | null;
  languages?: string[] | null;
  teachingMode?: TutorTeachingMode | null;
  availability?: string | null;
  contactPreference?: TutorContactPreference | null;
  /** Tutor-controlled opt-in toggles for displaying direct contact publicly */
  showPhonePublicly?: boolean;
  showEmailPublicly?: boolean;
  /** Compact image-based CV / resume pages (max 2) */
  cvImages?: TutorCvImage[] | null;
  /** Optional YouTube / Shorts intro or demo class video URL */
  introVideoUrl?: string | null;
  /** Exam boards, curricula & levels taught */
  curricula?: string[] | null;
  /** Short bullet highlights describing class approach (max 5) */
  teachingHighlights?: string[] | null;
  /** Structured education & certifications timeline (max 5) */
  education?: TutorEducationEntry[] | null;
  /** Flexible key-value stat/highlight tiles (max 4) */
  customHighlights?: TutorCustomHighlight[] | null;
  /** Optional external links (LinkedIn, Portfolio) */
  socialLinks?: TutorSocialLinks | null;
  link: string;
  group: TutorGroup;
  /** Admin-controlled display rank (0 = #1 on Homepage & /tutors) */
  sortOrder?: number | null;
  isDraft?: boolean;
  isArchived?: boolean;
  /** Private admin-approved Google email allowed to sign in and edit this profile */
  accountEmail?: string | null;
  /** Optional admin-only trust toggle allowing this tutor's edits to publish immediately */
  autoApproveEdits?: boolean;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string | null;
}

export type TutorSubmissionType = "update" | "new";
export type TutorSubmissionStatus = "pending" | "approved" | "rejected";

export interface TutorSubmissionProposedData {
  name: string;
  role: string;
  degree: string;
  gender: TutorGender;
  image?: string | null;
  imagePublicId?: string | null;
  phone?: string | null;
  email?: string | null;
  bio?: string | null;
  expertise?: string[] | null;
  experienceYears?: number | null;
  languages?: string[] | null;
  teachingMode?: TutorTeachingMode | null;
  availability?: string | null;
  showPhonePublicly?: boolean;
  showEmailPublicly?: boolean;
  cvImages?: TutorCvImage[] | null;
  introVideoUrl?: string | null;
  curricula?: string[] | null;
  teachingHighlights?: string[] | null;
  education?: TutorEducationEntry[] | null;
  customHighlights?: TutorCustomHighlight[] | null;
  socialLinks?: TutorSocialLinks | null;
}

export interface TutorSubmission {
  id: string;
  submissionType: TutorSubmissionType;
  status: TutorSubmissionStatus;
  targetTutorId?: string | null;
  targetTutorName?: string | null;
  // Legacy field names retained for existing Firestore submissions compatibility
  targetFacultyId?: string | null;
  targetFacultyName?: string | null;
  proposed: TutorSubmissionProposedData;
  submitterNote?: string | null;
  submitterEmail?: string | null;
  submitterUid?: string | null;
  submittedAt: string;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
}

export const TUTOR_MEMBERS: TutorMember[] = [
  {
    id: "fakeha-ali-khan",
    name: "Ms. Fakeha Ali Khan",
    role: "Head of Science",
    degree: "MS Biotechnology",
    gender: "female",
    image: null,
    phone: "+92 331 0207775",
    email: null,
    bio: null,
    expertise: ["Biology", "Science Mentorship", "Exam Preparation"],
    experienceYears: null,
    languages: ["English", "Urdu"],
    teachingMode: "Online",
    availability: null,
    contactPreference: "admin-desk",
    link: "https://wa.me/923310207775",
    group: "academy-head",
  },
  {
    id: "rabia-farhat",
    name: "Ms. Kanwal Zulfiqar",
    role: "Mathematics Lead",
    degree: "MSc Mathematics",
    gender: "female",
    image: null,
    phone: "+92 323 5893245",
    email: null,
    bio: null,
    expertise: ["Mathematics", "O/A Levels", "Problem Solving"],
    experienceYears: null,
    languages: ["English", "Urdu"],
    teachingMode: "Online",
    availability: null,
    contactPreference: "admin-desk",
    link: "https://wa.me/923235893245",
    group: "academy-head",
  },
  {
    id: "kanwal-zulfiqar",
    name: "Ms. Rabia Farhat",
    role: "Head of English Department",
    degree: "MA Literature",
    gender: "female",
    image: null,
    phone: "Inquire",
    email: null,
    bio: null,
    expertise: ["English Literature", "Writing Skills"],
    experienceYears: null,
    languages: ["English", "Urdu"],
    teachingMode: "Online",
    availability: null,
    contactPreference: "admin-desk",
    link: "https://wa.me/923310207775",
    group: "academy-head",
  },
  {
    id: "hammad-tariq",
    name: "Mr. Hammad Tariq",
    role: "Quran Instructor",
    degree: "Shahadat ul Almiya",
    gender: "male",
    image: null,
    phone: "+92 301 7781144",
    email: "hammad.tariq@scholarlink.edu.pk",
    bio: "Specialized Quran instructor focused on Tajweed fluency, memorization planning, and consistent recitation confidence for school-age learners.",
    expertise: ["Nazra", "Hifz", "Tajweed"],
    experienceYears: 8,
    languages: ["Arabic", "Urdu"],
    teachingMode: "Hybrid",
    availability: "Mon-Thu | 4:00 PM - 9:00 PM PKT",
    contactPreference: "admin-desk",
    link: "https://wa.me/923310207775",
    group: "general-faculty",
  },
  {
    id: "alina-shah",
    name: "Ms. Alina Shah",
    role: "Computer Skills Trainer",
    degree: "BS Computer Science",
    gender: "female",
    image: null,
    phone: "+92 333 9054421",
    email: "alina.shah@scholarlink.edu.pk",
    bio: "Guides beginners in computer fundamentals, productivity tools, and practical digital workflows for academic and professional use.",
    expertise: ["Computer Basics", "Office Skills", "Digital Literacy"],
    experienceYears: 6,
    languages: ["English", "Urdu"],
    teachingMode: "Online",
    availability: "Tue-Sat | 3:00 PM - 8:00 PM PKT",
    contactPreference: "admin-desk",
    link: "https://wa.me/923235893245",
    group: "general-faculty",
  },
  {
    id: "usman-khalid",
    name: "Mr. Usman Khalid",
    role: "Physics Lecturer",
    degree: "MPhil Physics",
    gender: "male",
    image: null,
    phone: "+92 321 4418820",
    email: null,
    bio: "Teaches conceptual physics through exam-focused numericals and simplified topic breakdowns for board and entry-test students.",
    expertise: ["Physics", "Conceptual Problem Solving"],
    experienceYears: 5,
    languages: ["English", "Urdu"],
    teachingMode: "Online",
    availability: null,
    contactPreference: "admin-desk",
    link: "https://wa.me/923310207775",
    group: "general-faculty",
  },
  {
    id: "sana-adeel",
    name: "Ms. Sana Adeel",
    role: "Creative Media Mentor",
    degree: "BS Media Sciences",
    gender: "female",
    image: null,
    phone: "+92 345 2207740",
    email: null,
    bio: "Mentors students in creative media production with practical assignments in editing, visual storytelling, and portfolio work.",
    expertise: ["Video Editing", "Graphic Content", "Creative Workflows"],
    experienceYears: null,
    languages: ["English", "Urdu"],
    teachingMode: "Online",
    availability: "Weekend batches available",
    contactPreference: "admin-desk",
    link: "https://wa.me/923235893245",
    group: "general-faculty",
  },
];

export function isLeadTutor(member: Pick<TutorMember, "group">) {
  return member.group === "academy-head";
}

export function stripPrivateTutorFields(member: TutorMember): TutorMember {
  const copy: TutorMember = { ...member };
  delete copy.accountEmail;
  delete copy.autoApproveEdits;
  return copy;
}

export function getTutorGroupLabel(group: TutorGroup) {
  return group === "academy-head" ? "Lead Tutor" : "Subject Tutor";
}

export function getTutorImage(member: TutorMember) {
  if (member.image) {
    return member.image;
  }

  return member.gender === "male"
    ? "/assets/placeholders/tutor-male.svg"
    : "/assets/placeholders/tutor-female.svg";
}

export function getTutorName(member: TutorMember) {
  return member.name?.trim() || "Tutor";
}

export function getTutorRole(member: TutorMember) {
  return member.role?.trim() || "Subject Tutor";
}

export function getTutorDegree(member: TutorMember) {
  return member.degree?.trim() || "Qualification details will be updated soon.";
}

export function getTutorBio(member: TutorMember) {
  return member.bio?.trim() || "Profile summary will be available soon.";
}

export function getTutorExpertise(member: TutorMember) {
  return member.expertise?.length ? member.expertise : ["General Mentorship"];
}

export function getTutorExperience(member: TutorMember) {
  return member.experienceYears
    ? `${member.experienceYears}+ years`
    : "Experience details on request.";
}

export function getTutorLanguages(member: TutorMember) {
  return member.languages?.length
    ? member.languages.join(", ")
    : "Languages will be shared on request.";
}

export function getTutorAvailability(member: TutorMember) {
  return member.availability?.trim() || "Please contact admin for availability.";
}

export const LEAD_TUTORS = TUTOR_MEMBERS.filter((member) => isLeadTutor(member));

export const SUBJECT_TUTORS = TUTOR_MEMBERS.filter((member) => !isLeadTutor(member));

export type TutorApplicationStatus =
  | "new"
  | "shortlisted"
  | "interviewed"
  | "hired"
  | "rejected";

export interface TutorApplication {
  id: string;
  status: TutorApplicationStatus;
  applicantUid: string;
  googleEmail: string;
  fullName: string;
  whatsapp: string;
  cityCountry?: string | null;
  timezone?: string | null;
  gender: TutorGender;
  degree: string;
  experienceYears?: number | null;
  subjects: string[];
  curricula: string[];
  languages: string[];
  availability?: string | null;
  bio: string;
  demoVideoUrl?: string | null;
  resumeUrl?: string | null;
  resumeFileName?: string | null;
  resumePublicId?: string | null;
  resumeResourceType?: "raw" | "image" | null;
  referredBy?: string | null;
  adminNotes?: string | null;
  onboardedTutorId?: string | null;
  submittedAt: string;
  reviewedAt?: string | null;
  reviewedBy?: string | null;
}

export interface TutorHiringConfig {
  isHiring: boolean;
  headline: string;
  prioritySubjects: string[];
  updatedAt?: string;
  updatedBy?: string | null;
}

export const DEFAULT_TUTOR_HIRING_CONFIG: TutorHiringConfig = {
  isHiring: true,
  headline: "Subjects We Are Hiring For",
  prioritySubjects: [
    "O/A Level Maths & Sciences",
    "IGCSE Specialists",
    "IELTS & Spoken English",
    "Female Quran & Tajweed Tutors",
    "Python & Coding Mentors",
  ],
};

export const TUTOR_CURRICULA_OPTIONS: string[] = [
  "IGCSE / GCSE",
  "Cambridge O/A Levels",
  "IB Diploma",
  "American / AP",
  "SAT / IELTS",
  "Quran & Tajweed",
  "Coding & Computer Science",
  "Creative Media",
  "Primary & Middle School",
];

export function normalizeSafeExternalUrl(raw?: string | null): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString().slice(0, 500);
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(raw?: string | null): string | null {
  const safe = normalizeSafeExternalUrl(raw);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    let candidate: string | null = null;

    if (host === "youtu.be") {
      candidate = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (parsed.pathname === "/watch") {
        candidate = parsed.searchParams.get("v");
      } else if (
        parsed.pathname.startsWith("/embed/") ||
        parsed.pathname.startsWith("/shorts/")
      ) {
        candidate = parsed.pathname.split("/").filter(Boolean)[1] ?? null;
      }
    }

    if (!candidate || !/^[A-Za-z0-9_-]{11}$/.test(candidate.trim())) {
      return null;
    }
    return `https://www.youtube-nocookie.com/embed/${candidate.trim()}`;
  } catch {
    return null;
  }
}

export function normalizeTutorCvImages(input: unknown): TutorCvImage[] | null {
  if (!Array.isArray(input)) return null;
  const cleaned: TutorCvImage[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    const rawUrl = typeof raw.url === "string" ? raw.url.trim() : "";
    if (!rawUrl) continue;
    const safeUrl = rawUrl.startsWith("/")
      ? rawUrl.slice(0, 500)
      : normalizeSafeExternalUrl(rawUrl);
    if (!safeUrl) continue;
    cleaned.push({
      url: safeUrl,
      publicId:
        typeof raw.publicId === "string" && raw.publicId.trim()
          ? raw.publicId.trim().slice(0, 240)
          : null,
      label:
        typeof raw.label === "string" && raw.label.trim()
          ? raw.label.trim().slice(0, 60)
          : null,
    });
    if (cleaned.length >= 2) break;
  }
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeTutorEducation(
  input: unknown
): TutorEducationEntry[] | null {
  if (!Array.isArray(input)) return null;
  const cleaned: TutorEducationEntry[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    const title =
      typeof raw.title === "string" ? raw.title.trim().slice(0, 120) : "";
    if (!title) continue;
    cleaned.push({
      title,
      institution:
        typeof raw.institution === "string" && raw.institution.trim()
          ? raw.institution.trim().slice(0, 120)
          : null,
      year:
        typeof raw.year === "string" && raw.year.trim()
          ? raw.year.trim().slice(0, 24)
          : null,
    });
    if (cleaned.length >= 5) break;
  }
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeTutorCustomHighlights(
  input: unknown
): TutorCustomHighlight[] | null {
  if (!Array.isArray(input)) return null;
  const cleaned: TutorCustomHighlight[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    const label =
      typeof raw.label === "string" ? raw.label.trim().slice(0, 48) : "";
    const value =
      typeof raw.value === "string" ? raw.value.trim().slice(0, 80) : "";
    if (!label || !value) continue;
    cleaned.push({ label, value });
    if (cleaned.length >= 4) break;
  }
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeTutorSocialLinks(
  input: unknown
): TutorSocialLinks | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const linkedin = normalizeSafeExternalUrl(
    typeof raw.linkedin === "string" ? raw.linkedin : null
  );
  const portfolio = normalizeSafeExternalUrl(
    typeof raw.portfolio === "string" ? raw.portfolio : null
  );
  if (!linkedin && !portfolio) return null;
  return { linkedin, portfolio };
}

/**
 * Deterministic display order for tutors across Homepage, /tutors, and Admin Studio.
 * Ranked tutors (finite `sortOrder`) come first in ascending order; unranked tutors
 * fall back to Lead Tutors first, then alphabetical by display name.
 */
export function sortTutorsByRank(tutors: TutorMember[]): TutorMember[] {
  return [...tutors].sort((a, b) => {
    const aHas = typeof a.sortOrder === "number" && Number.isFinite(a.sortOrder);
    const bHas = typeof b.sortOrder === "number" && Number.isFinite(b.sortOrder);

    if (aHas && bHas && a.sortOrder !== b.sortOrder) {
      return (a.sortOrder as number) - (b.sortOrder as number);
    }
    if (aHas !== bHas) {
      return aHas ? -1 : 1;
    }

    const aLead = isLeadTutor(a) ? 0 : 1;
    const bLead = isLeadTutor(b) ? 0 : 1;
    if (aLead !== bLead) {
      return aLead - bLead;
    }

    return getTutorName(a).localeCompare(getTutorName(b));
  });
}

/**
 * Selects the top N (default 3) active tutors to feature on the Homepage,
 * strictly respecting Admin's ranking order.
 */
export function selectHomepageTutors(
  tutors: TutorMember[],
  limit = 3
): TutorMember[] {
  const active = tutors.filter((t) => !t.isArchived && !t.isDraft);
  return sortTutorsByRank(active).slice(0, limit);
}

/**
 * Demo/showcase placeholder records (e.g. showcase-tutor-zainab) should stay
 * out of sitemap.xml and /llms.txt so search engines only index real faculty.
 */
export function isDemoShowcaseTutor(tutor: Pick<TutorMember, "id">): boolean {
  const id = (tutor.id ?? "").trim().toLowerCase();
  return id.startsWith("showcase-") || id.startsWith("demo-") || id.startsWith("test-");
}

function slugifyTutorText(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/^(ms|mr|mrs|dr|prof|sir|miss|hafiz|qari|qaria|ustad|ustada|maulana|maulvi)\.?\s+/i, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Returns a clean, human-readable canonical URL slug for a tutor
 * (e.g., "Ms. Fakeha Ali Khan" -> "fakeha-ali-khan").
 * If `allTutors` is passed and two tutors share the same base slug,
 * appends a deterministic short ID suffix to prevent collisions.
 */
export function getTutorSlug(
  tutor: Pick<TutorMember, "id" | "name" | "slug">,
  allTutors?: Array<Pick<TutorMember, "id" | "name" | "slug">>
): string {
  const explicit = tutor.slug?.trim();
  const base = explicit
    ? slugifyTutorText(explicit)
    : slugifyTutorText(tutor.name ?? "") || slugifyTutorText(tutor.id) || tutor.id.toLowerCase();

  if (!allTutors || allTutors.length <= 1) {
    return base;
  }

  const collisions = allTutors.filter((item) => {
    const itemExplicit = item.slug?.trim();
    const itemBase = itemExplicit
      ? slugifyTutorText(itemExplicit)
      : slugifyTutorText(item.name ?? "") || slugifyTutorText(item.id) || item.id.toLowerCase();
    return itemBase === base;
  });

  if (collisions.length <= 1) {
    return base;
  }

  const suffix = tutor.id
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 4);
  return suffix ? `${base}-${suffix}` : base;
}

export function getTutorHref(
  tutor: Pick<TutorMember, "id" | "name" | "slug">,
  allTutors?: Array<Pick<TutorMember, "id" | "name" | "slug">>
): string {
  return `/tutors/${encodeURIComponent(getTutorSlug(tutor, allTutors))}`;
}

export function findTutorBySlugOrId(
  tutors: TutorMember[],
  rawParam: string
): { tutor: TutorMember; canonicalSlug: string; matchedByLegacyId: boolean } | null {
  let decoded = rawParam;
  try {
    decoded = decodeURIComponent(rawParam);
  } catch {
    decoded = rawParam;
  }
  const normalized = decoded.trim().toLowerCase();
  if (!normalized) return null;

  for (const item of tutors) {
    const canonicalSlug = getTutorSlug(item, tutors);
    if (canonicalSlug.toLowerCase() === normalized) {
      return {
        tutor: item,
        canonicalSlug,
        matchedByLegacyId: false,
      };
    }
  }

  for (const item of tutors) {
    if (item.id.trim().toLowerCase() === normalized) {
      const canonicalSlug = getTutorSlug(item, tutors);
      return {
        tutor: item,
        canonicalSlug,
        matchedByLegacyId: canonicalSlug.toLowerCase() !== normalized,
      };
    }
  }

  return null;
}
