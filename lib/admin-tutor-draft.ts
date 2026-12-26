import type {
  TutorContactPreference,
  TutorCustomHighlight,
  TutorCvImage,
  TutorEducationEntry,
  TutorGender,
  TutorGroup,
  TutorMember,
  TutorSubmission,
  TutorTeachingMode,
} from "@/lib/tutors";

export type TutorDraft = {
  id: string;
  name: string;
  role: string;
  degree: string;
  gender: TutorGender;
  image: string;
  phone: string;
  email: string;
  bio: string;
  expertiseText: string;
  experienceText: string;
  languagesText: string;
  teachingMode: TutorTeachingMode;
  availability: string;
  contactPreference: TutorContactPreference;
  showPhonePublicly: boolean;
  showEmailPublicly: boolean;
  cvImages: TutorCvImage[];
  introVideoUrl: string;
  curricula: string[];
  teachingHighlightsText: string;
  education: TutorEducationEntry[];
  customHighlights: TutorCustomHighlight[];
  linkedinUrl: string;
  portfolioUrl: string;
  link: string;
  group: TutorGroup;
  isDraft: boolean;
  isArchived: boolean;
  accountEmail: string;
  autoApproveEdits: boolean;
};

export const EMPTY_TUTOR_DRAFT: TutorDraft = {
  id: "",
  name: "",
  role: "",
  degree: "",
  gender: "female",
  image: "",
  phone: "",
  email: "",
  bio: "",
  expertiseText: "",
  experienceText: "",
  languagesText: "",
  teachingMode: "Online",
  availability: "",
  contactPreference: "admin-desk",
  showPhonePublicly: false,
  showEmailPublicly: false,
  cvImages: [],
  introVideoUrl: "",
  curricula: [],
  teachingHighlightsText: "",
  education: [],
  customHighlights: [],
  linkedinUrl: "",
  portfolioUrl: "",
  link: "https://wa.me/923310207775",
  group: "general-faculty",
  isDraft: false,
  isArchived: false,
  accountEmail: "",
  autoApproveEdits: false,
};

export function draftFromMember(item: TutorMember): TutorDraft {
  return {
    id: item.id,
    name: item.name ?? "",
    role: item.role ?? "",
    degree: item.degree ?? "",
    gender: item.gender ?? "female",
    image: item.image ?? "",
    phone: item.phone ?? "",
    email: item.email ?? "",
    bio: item.bio ?? "",
    expertiseText: (item.expertise ?? []).join(", "),
    experienceText: item.experienceYears ? String(item.experienceYears) : "",
    languagesText: (item.languages ?? []).join(", "),
    teachingMode: item.teachingMode ?? "Online",
    availability: item.availability ?? "",
    contactPreference: item.contactPreference ?? "admin-desk",
    showPhonePublicly: Boolean(item.showPhonePublicly),
    showEmailPublicly: Boolean(item.showEmailPublicly),
    cvImages: item.cvImages ?? [],
    introVideoUrl: item.introVideoUrl ?? "",
    curricula: item.curricula ?? [],
    teachingHighlightsText: (item.teachingHighlights ?? []).join("\n"),
    education: item.education ?? [],
    customHighlights: item.customHighlights ?? [],
    linkedinUrl: item.socialLinks?.linkedin ?? "",
    portfolioUrl: item.socialLinks?.portfolio ?? "",
    link: item.link || "https://wa.me/923310207775",
    group: item.group ?? "general-faculty",
    isDraft: Boolean(item.isDraft),
    isArchived: item.isArchived ?? false,
    accountEmail: item.accountEmail ?? "",
    autoApproveEdits: Boolean(item.autoApproveEdits),
  };
}

export function draftFromSubmission(
  submission: TutorSubmission,
  existing?: TutorMember | null
): TutorDraft {
  const p = submission.proposed;
  return {
    id: existing?.id ?? "",
    name: p.name ?? existing?.name ?? "",
    role: p.role ?? existing?.role ?? "",
    degree: p.degree ?? existing?.degree ?? "",
    gender: p.gender ?? existing?.gender ?? "female",
    image: p.image ?? existing?.image ?? "",
    phone: p.phone ?? existing?.phone ?? "",
    email: p.email ?? existing?.email ?? "",
    bio: p.bio ?? existing?.bio ?? "",
    expertiseText: (p.expertise ?? existing?.expertise ?? []).join(", "),
    experienceText:
      p.experienceYears !== undefined && p.experienceYears !== null
        ? String(p.experienceYears)
        : existing?.experienceYears
          ? String(existing.experienceYears)
          : "",
    languagesText: (p.languages ?? existing?.languages ?? []).join(", "),
    teachingMode: p.teachingMode ?? existing?.teachingMode ?? "Online",
    availability: p.availability ?? existing?.availability ?? "",
    contactPreference: existing?.contactPreference ?? "admin-desk",
    showPhonePublicly:
      p.showPhonePublicly !== undefined
        ? Boolean(p.showPhonePublicly)
        : Boolean(existing?.showPhonePublicly),
    showEmailPublicly:
      p.showEmailPublicly !== undefined
        ? Boolean(p.showEmailPublicly)
        : Boolean(existing?.showEmailPublicly),
    cvImages: p.cvImages ?? existing?.cvImages ?? [],
    introVideoUrl: p.introVideoUrl ?? existing?.introVideoUrl ?? "",
    curricula: p.curricula ?? existing?.curricula ?? [],
    teachingHighlightsText: (
      p.teachingHighlights ??
      existing?.teachingHighlights ??
      []
    ).join("\n"),
    education: p.education ?? existing?.education ?? [],
    customHighlights: p.customHighlights ?? existing?.customHighlights ?? [],
    linkedinUrl:
      p.socialLinks?.linkedin ?? existing?.socialLinks?.linkedin ?? "",
    portfolioUrl:
      p.socialLinks?.portfolio ?? existing?.socialLinks?.portfolio ?? "",
    link: existing?.link || "https://wa.me/923310207775",
    group: existing?.group ?? "general-faculty",
    isDraft: Boolean(existing?.isDraft),
    isArchived: existing?.isArchived ?? false,
    accountEmail: existing?.accountEmail ?? submission.submitterEmail ?? "",
    autoApproveEdits: Boolean(existing?.autoApproveEdits),
  };
}
