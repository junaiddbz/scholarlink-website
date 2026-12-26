export type AnnouncementPriority = 1 | 2 | 3 | 4 | 5;
export type AnnouncementCtaStyle = "primary" | "accent" | "whatsapp";

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  ctaStyle?: AnnouncementCtaStyle | null;
  priority: AnnouncementPriority;
  isPublished: boolean;
  isPinned: boolean;
  publishAt?: string | null;
  expiresAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string | null;
}

export interface AnnouncementCtaOption {
  href: string;
  label: string;
  recommendedCtaLabel: string;
  group?: "pages" | "categories" | "programs";
}

export const ANNOUNCEMENT_CTA_OPTIONS: AnnouncementCtaOption[] = [
  { href: "/", label: "Home", recommendedCtaLabel: "Go Home", group: "pages" },
  {
    href: "/academic-tutoring",
    label: "Academic Tutoring",
    recommendedCtaLabel: "Explore Academic Tutoring",
    group: "pages",
  },
  {
    href: "/courses",
    label: "Courses (All)",
    recommendedCtaLabel: "Explore Courses",
    group: "pages",
  },
  {
    href: "/request-tutor",
    label: "Request a Tutor (Demo Form)",
    recommendedCtaLabel: "Book Free Demo",
    group: "pages",
  },
  {
    href: "/admissions",
    label: "Admissions",
    recommendedCtaLabel: "See Admissions Guide",
    group: "pages",
  },
  {
    href: "/tutors",
    label: "Tutors Directory",
    recommendedCtaLabel: "Meet Our Tutors",
    group: "pages",
  },
  {
    href: "/become-a-tutor",
    label: "Become a Tutor (Hiring / Apply)",
    recommendedCtaLabel: "Become a Tutor",
    group: "pages",
  },
  {
    href: "/reviews",
    label: "Reviews",
    recommendedCtaLabel: "Read Reviews",
    group: "pages",
  },
  {
    href: "/leave-review",
    label: "Leave a Review",
    recommendedCtaLabel: "Leave a Review",
    group: "pages",
  },
  {
    href: "/about",
    label: "About Us",
    recommendedCtaLabel: "Learn More",
    group: "pages",
  },
  {
    href: "/privacy",
    label: "Privacy Policy",
    recommendedCtaLabel: "View Privacy Policy",
    group: "pages",
  },
  {
    href: "/portal",
    label: "Portal Hub (Tutor & Admin)",
    recommendedCtaLabel: "Open Portal",
    group: "pages",
  },
  {
    href: "/portal/tutor",
    label: "Tutor Portal",
    recommendedCtaLabel: "Open Tutor Portal",
    group: "pages",
  },
];

export function parseAnnouncementTime(value?: string | null) {
  if (!value) {
    return null;
  }

  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function isAnnouncementActive(item: AnnouncementItem, nowMs = Date.now()) {
  if (!item.isPublished) {
    return false;
  }

  const publishAtMs = parseAnnouncementTime(item.publishAt);
  if (publishAtMs !== null && publishAtMs > nowMs) {
    return false;
  }

  const expiresAtMs = parseAnnouncementTime(item.expiresAt);
  if (expiresAtMs !== null && expiresAtMs <= nowMs) {
    return false;
  }

  return true;
}

function getSortTimestamp(item: AnnouncementItem) {
  return (
    parseAnnouncementTime(item.publishAt) ??
    parseAnnouncementTime(item.updatedAt) ??
    parseAnnouncementTime(item.createdAt) ??
    0
  );
}

export function sortAnnouncements(items: AnnouncementItem[]) {
  return [...items].sort((a, b) => {
    const pinnedDiff = Number(b.isPinned) - Number(a.isPinned);
    if (pinnedDiff !== 0) {
      return pinnedDiff;
    }

    const priorityDiff = a.priority - b.priority;
    if (priorityDiff !== 0) {
      return priorityDiff;
    }

    return getSortTimestamp(b) - getSortTimestamp(a);
  });
}

export const ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: "announcement-rolling-demo",
    title: "Free 1-on-1 Trial Demo Class Available",
    message:
      "Start anytime with flexible UK, GCC, Canada, and Pakistan timings across Academic, IELTS, Quran, and Coding tracks.",
    ctaLabel: "Book Free Demo",
    ctaHref: "/request-tutor",
    priority: 1,
    isPublished: true,
    isPinned: true,
    publishAt: null,
    expiresAt: null,
  },
  {
    id: "announcement-ielts-coaching",
    title: "Personalized IELTS & Spoken English Coaching",
    message:
      "Target your required band with live speaking drills, essay feedback, and timed mock test reviews.",
    ctaLabel: "Explore Languages",
    ctaHref: "/courses?category=language",
    priority: 2,
    isPublished: true,
    isPinned: false,
    publishAt: null,
    expiresAt: null,
  },
  {
    id: "announcement-parent-progress",
    title: "Weekly Progress Briefings For Parents",
    message:
      "Stay informed every week with tutor updates, homework tracking, and exam readiness checkpoints.",
    ctaLabel: "Request a Tutor",
    ctaHref: "/request-tutor",
    priority: 3,
    isPublished: true,
    isPinned: false,
    publishAt: null,
    expiresAt: null,
  },
];
