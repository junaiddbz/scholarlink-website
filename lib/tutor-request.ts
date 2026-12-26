export const FORM_STEPS = [
  { id: 1, label: "Student & Subjects", shortLabel: "Student" },
  { id: 2, label: "Schedule & Contact", shortLabel: "Schedule" },
  { id: 3, label: "Review & Submit", shortLabel: "Submit" },
] as const;

export const DRAFT_STORAGE_KEY = "scholarlink_tutor_request_v3";
export const WHATSAPP_NUMBER = "923310207775";
export const CONTACT_EMAIL = "scholarlinkonlinetutors@gmail.com";

export const ADULT_LEARNER_GRADE = "Adult Learner";
export const COURSE_APPLICATION_TRACK = "Course Application";
export const SELF_RELATION = "Self (Adult)";

export type TutorRequestStatus =
  | "new"
  | "contacted"
  | "scheduled"
  | "enrolled"
  | "archived";

export interface TutorRequestRecord {
  id: string;
  referenceCode: string;
  status: TutorRequestStatus;
  studentName: string;
  studentAge?: string | null;
  currentGrade: string;
  schoolCurriculum?: string | null;
  targetSubjects: string[];
  guardianName: string;
  relation: string;
  guardianPhone: string;
  guardianEmail: string;
  country: string;
  timezone: string;
  preferredSchedule: string;
  goals?: string | null;
  source?: string | null;
  sourceCourseId?: string | null;
  sourceCourseTitle?: string | null;
  programType?: string | null;
  preferredTutorId?: string | null;
  preferredTutorName?: string | null;
  adminNotes?: string | null;
  submittedAt: string;
  updatedAt?: string;
  updatedBy?: string | null;
}

export type TutorRequestState = {
  studentName: string;
  studentAge: string;
  currentGrade: string;
  schoolCurriculum: string;
  targetSubjects: string[];
  guardianName: string;
  relation: string;
  guardianPhone: string;
  guardianEmail: string;
  country: string;
  timezone: string;
  preferredSchedule: string;
  goals: string;
  consent: boolean;
};

export type TutorRequestFieldErrors = Partial<
  Record<keyof TutorRequestState, string>
>;

export const GRADE_OPTIONS = [
  "Grade 1 - 5 (Primary)",
  "Grade 6 - 8 (Middle)",
  "Grade 9 - 10",
  "Grade 11 - 12",
  "O Levels / IGCSE",
  "A Levels",
  "IB Diploma",
  "University / College",
  ADULT_LEARNER_GRADE,
];

export const CURRICULUM_OPTIONS = [
  COURSE_APPLICATION_TRACK,
  "Cambridge (IGCSE / O & A Levels)",
  "IB (International Baccalaureate)",
  "British National Curriculum (GCSE)",
  "American Curriculum",
  "Federal / Local Board",
  "Home School",
];

export const RELATION_OPTIONS = [
  "Mother",
  "Father",
  "Guardian",
  SELF_RELATION,
  "Other",
];

export const TIMEZONE_OPTIONS = [
  "PKT (UTC+5)",
  "GST (UTC+4)",
  "AST (UTC+3)",
  "GMT (UTC+0)",
  "EST (UTC-5)",
  "PST (UTC-8)",
  "AEST (UTC+10)",
  "Other",
];

export const SCHEDULE_CARDS = [
  {
    value: "Weekday Evening",
    label: "Weekday Evening",
    note: "Mon - Fri after school",
  },
  {
    value: "Weekend Morning",
    label: "Weekend Morning",
    note: "Sat - Sun morning",
  },
  {
    value: "Weekend Evening",
    label: "Weekend Evening",
    note: "Sat - Sun afternoon/eve",
  },
  { value: "Flexible", label: "Flexible", note: "Open to tutor slots" },
];

export function isAdultLearnerGrade(grade: string): boolean {
  const g = grade.trim().toLowerCase();
  return g === "adult learner" || g.includes("adult learner");
}

export function isCurriculumOptional(
  grade: string,
  isCourseEnrollment = false
): boolean {
  return isCourseEnrollment || isAdultLearnerGrade(grade);
}

export function detectUserLocaleDefaults(): {
  country?: string;
  timezone?: string;
} {
  try {
    const iana = (
      Intl.DateTimeFormat().resolvedOptions().timeZone || ""
    ).toLowerCase();
    if (iana === "asia/karachi")
      return { country: "Pakistan", timezone: "PKT (UTC+5)" };
    if (iana === "asia/dubai")
      return { country: "United Arab Emirates", timezone: "GST (UTC+4)" };
    if (iana === "asia/muscat")
      return { country: "Oman", timezone: "GST (UTC+4)" };
    if (iana === "asia/riyadh")
      return { country: "Saudi Arabia", timezone: "AST (UTC+3)" };
    if (iana === "asia/qatar")
      return { country: "Qatar", timezone: "AST (UTC+3)" };
    if (iana === "asia/bahrain")
      return { country: "Bahrain", timezone: "AST (UTC+3)" };
    if (iana === "europe/london")
      return { country: "United Kingdom", timezone: "GMT (UTC+0)" };
    if (iana === "america/toronto")
      return { country: "Canada", timezone: "EST (UTC-5)" };
    if (iana === "america/vancouver")
      return { country: "Canada", timezone: "PST (UTC-8)" };
    if (iana === "america/new_york" || iana === "america/detroit")
      return { country: "United States", timezone: "EST (UTC-5)" };
    if (iana === "america/los_angeles")
      return { country: "United States", timezone: "PST (UTC-8)" };
    if (iana.startsWith("australia/"))
      return { country: "Australia", timezone: "AEST (UTC+10)" };

    const offsetHours = -new Date().getTimezoneOffset() / 60;
    if (offsetHours === 5) return { timezone: "PKT (UTC+5)" };
    if (offsetHours === 4) return { timezone: "GST (UTC+4)" };
    if (offsetHours === 3) return { timezone: "AST (UTC+3)" };
    if (offsetHours === 0) return { timezone: "GMT (UTC+0)" };
    if (offsetHours === -5) return { timezone: "EST (UTC-5)" };
    if (offsetHours === -8) return { timezone: "PST (UTC-8)" };
  } catch {
    // Ignore Intl errors
  }
  return {};
}

export function createInitialTutorRequestState(
  sourceCourseTitle: string,
  sourceProgramType = "",
  preferredTutorName = ""
): TutorRequestState {
  const isSkillCourse = sourceProgramType === "course";
  const defaultGoal = sourceCourseTitle
    ? isSkillCourse
      ? `Interested in enrolling in ${sourceCourseTitle}.`
      : `Looking for 1-on-1 tutoring for ${sourceCourseTitle}.`
    : preferredTutorName
      ? `Preferred tutor: ${preferredTutorName}.`
      : "";

  return {
    studentName: "",
    studentAge: "",
    currentGrade: "",
    schoolCurriculum: isSkillCourse ? COURSE_APPLICATION_TRACK : "",
    targetSubjects: sourceCourseTitle ? [sourceCourseTitle] : [],
    guardianName: "",
    relation: "Mother",
    guardianPhone: "",
    guardianEmail: "",
    country: "",
    timezone: "",
    preferredSchedule: "Flexible",
    goals: defaultGoal,
    consent: false,
  };
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 7;
}

export function validateTutorRequestStep(
  form: TutorRequestState,
  targetStep: number,
  options?: { isCourseEnrollment?: boolean }
): TutorRequestFieldErrors {
  const nextErrors: TutorRequestFieldErrors = {};
  const curriculumNotRequired = isCurriculumOptional(
    form.currentGrade,
    Boolean(options?.isCourseEnrollment)
  );

  if (targetStep === 1) {
    if (!form.studentName.trim()) {
      nextErrors.studentName = "Please enter the student's name.";
    }
    if (!form.currentGrade.trim()) {
      nextErrors.currentGrade = "Please select a grade or level from the list.";
    }
    if (!curriculumNotRequired && !form.schoolCurriculum.trim()) {
      nextErrors.schoolCurriculum = "Please select a curriculum or track from the list.";
    }
    if (form.targetSubjects.length === 0) {
      nextErrors.targetSubjects = "Select at least one subject or course.";
    }
  }

  if (targetStep === 2) {
    if (!form.guardianName.trim()) {
      nextErrors.guardianName = "Please enter a contact name.";
    }
    if (!form.guardianPhone.trim() || !isValidPhone(form.guardianPhone)) {
      nextErrors.guardianPhone =
        "Enter a valid phone or WhatsApp number (include country code).";
    }
    if (!form.guardianEmail.trim() || !isValidEmail(form.guardianEmail)) {
      nextErrors.guardianEmail = "Enter a valid email address.";
    }
    if (!form.country.trim()) {
      nextErrors.country = "Please select your country from the list.";
    }
    if (!form.timezone.trim()) {
      nextErrors.timezone = "Please select your timezone.";
    }
    if (!form.preferredSchedule.trim()) {
      nextErrors.preferredSchedule = "Please pick a preferred schedule.";
    }
  }

  if (targetStep === 3) {
    if (!form.consent) {
      nextErrors.consent =
        "Please confirm consent before submitting your request.";
    }
  }

  return nextErrors;
}

export function buildTutorRequestSummary(
  form: TutorRequestState,
  context: {
    source: string;
    sourceCourseId: string;
    sourceCourseTitle: string;
    isCourseEnrollment: boolean;
    isTutoringInquiry: boolean;
    preferredTutorId?: string;
    preferredTutorName?: string;
    referenceCode?: string;
  }
): string {
  const clean = (v: string) => v.trim() || "Not specified";
  const summaryHeading = context.isCourseEnrollment
    ? "*Scholarlink Course Demo & Enrollment Request*"
    : context.isTutoringInquiry
      ? "*Scholarlink Academic Tutoring & Free Demo Request*"
      : "*Scholarlink Tutor Request & Free Demo*";

  const showCurriculumLine =
    Boolean(form.schoolCurriculum.trim()) &&
    form.schoolCurriculum.trim() !== COURSE_APPLICATION_TRACK;

  return [
    summaryHeading,
    ...(context.referenceCode ? [`Reference: *${context.referenceCode}*`] : []),
    "",
    "*1) Student & Programs*",
    `- Student Name: ${clean(form.studentName)}`,
    ...(form.studentAge.trim() ? [`- Age: ${form.studentAge.trim()}`] : []),
    `- Level: ${clean(form.currentGrade)}`,
    ...(showCurriculumLine
      ? [`- Curriculum / Track: ${form.schoolCurriculum.trim()}`]
      : []),
    `- Selected Programs: ${form.targetSubjects.join(", ") || "Not specified"}`,
    ...(context.preferredTutorName
      ? [`- Preferred Tutor: ${context.preferredTutorName}`]
      : []),
    "",
    "*2) Schedule & Contact*",
    `- Contact: ${clean(form.guardianName)} (${clean(form.relation)})`,
    `- Phone / WhatsApp: ${clean(form.guardianPhone)}`,
    `- Email: ${clean(form.guardianEmail)}`,
    `- Country & Timezone: ${clean(form.country)} | ${clean(form.timezone)}`,
    `- Preferred Schedule: ${clean(form.preferredSchedule)}`,
    ...(form.goals.trim() ? [`- Notes: ${form.goals.trim()}`] : []),
    ...(context.sourceCourseTitle
      ? [
          "",
          `*Program Context:* ${context.sourceCourseTitle} (${
            context.isCourseEnrollment
              ? "Course"
              : context.isTutoringInquiry
                ? "Academic Tutoring"
                : context.sourceCourseId || context.source
          })`,
        ]
      : []),
    "",
    "Please share available slots for a free trial demo class.",
  ].join("\n");
}
