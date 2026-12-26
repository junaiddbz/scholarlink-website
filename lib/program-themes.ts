import {
  Atom,
  Award,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock3,
  Code2,
  Dna,
  FileText,
  FlaskConical,
  Globe,
  GraduationCap,
  ImageIcon,
  Landmark,
  Languages,
  LineChart,
  Monitor,
  Palette,
  PenTool,
  Target,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import type {
  CategoryColorTheme,
  CustomFieldIconKey,
  ProgramCategoryMeta,
  ProgramIconKey,
} from "@/lib/programs";

export interface CategoryThemeStyles {
  key: CategoryColorTheme;
  label: string;
  swatchClassName: string;
  badgeClassName: string;
  iconTileClassName: string;
  accentBarClassName: string;
}

export const CATEGORY_THEME_KEYS: CategoryColorTheme[] = [
  "blue",
  "amber",
  "emerald",
  "indigo",
  "rose",
  "violet",
  "teal",
  "slate",
];

export const CATEGORY_THEMES: Record<CategoryColorTheme, CategoryThemeStyles> = {
  blue: {
    key: "blue",
    label: "Ocean Blue",
    swatchClassName: "bg-blue-600",
    badgeClassName:
      "bg-blue-100 text-blue-900 ring-1 ring-blue-300/80 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25",
    iconTileClassName:
      "bg-blue-100/85 text-blue-800 ring-1 ring-blue-300/80 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25",
    accentBarClassName: "bg-blue-600",
  },
  amber: {
    key: "amber",
    label: "Warm Amber",
    swatchClassName: "bg-amber-500",
    badgeClassName:
      "bg-amber-100 text-amber-900 ring-1 ring-amber-300/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25",
    iconTileClassName:
      "bg-amber-100/85 text-amber-800 ring-1 ring-amber-300/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25",
    accentBarClassName: "bg-amber-500",
  },
  emerald: {
    key: "emerald",
    label: "Emerald",
    swatchClassName: "bg-emerald-600",
    badgeClassName:
      "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
    iconTileClassName:
      "bg-emerald-100/85 text-emerald-800 ring-1 ring-emerald-300/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
    accentBarClassName: "bg-emerald-600",
  },
  indigo: {
    key: "indigo",
    label: "Indigo",
    swatchClassName: "bg-indigo-600",
    badgeClassName:
      "bg-indigo-100 text-indigo-900 ring-1 ring-indigo-300/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25",
    iconTileClassName:
      "bg-indigo-100/85 text-indigo-800 ring-1 ring-indigo-300/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25",
    accentBarClassName: "bg-indigo-600",
  },
  rose: {
    key: "rose",
    label: "Rose",
    swatchClassName: "bg-rose-600",
    badgeClassName:
      "bg-rose-100 text-rose-900 ring-1 ring-rose-300/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25",
    iconTileClassName:
      "bg-rose-100/85 text-rose-800 ring-1 ring-rose-300/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25",
    accentBarClassName: "bg-rose-600",
  },
  violet: {
    key: "violet",
    label: "Violet",
    swatchClassName: "bg-violet-600",
    badgeClassName:
      "bg-violet-100 text-violet-900 ring-1 ring-violet-300/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25",
    iconTileClassName:
      "bg-violet-100/85 text-violet-800 ring-1 ring-violet-300/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25",
    accentBarClassName: "bg-violet-600",
  },
  teal: {
    key: "teal",
    label: "Teal",
    swatchClassName: "bg-teal-600",
    badgeClassName:
      "bg-teal-100 text-teal-900 ring-1 ring-teal-300/80 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-400/25",
    iconTileClassName:
      "bg-teal-100/85 text-teal-800 ring-1 ring-teal-300/80 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-400/25",
    accentBarClassName: "bg-teal-600",
  },
  slate: {
    key: "slate",
    label: "Slate",
    swatchClassName: "bg-slate-600",
    badgeClassName:
      "bg-slate-200 text-slate-900 ring-1 ring-slate-300/90 dark:bg-white/10 dark:text-slate-200 dark:ring-white/15",
    iconTileClassName:
      "bg-slate-200/80 text-slate-800 ring-1 ring-slate-300/90 dark:bg-white/10 dark:text-slate-200 dark:ring-white/15",
    accentBarClassName: "bg-slate-600",
  },
};

export function inferCategoryColorTheme(
  category?: Partial<ProgramCategoryMeta> | null
): CategoryColorTheme {
  if (category?.colorTheme && CATEGORY_THEMES[category.colorTheme]) {
    return category.colorTheme;
  }

  const id = (category?.id ?? "").toLowerCase().trim();
  if (id === "academic") return "blue";
  if (id === "language") return "amber";
  if (id === "quran") return "emerald";
  if (id === "computer") return "indigo";
  if (id === "media") return "rose";

  const title = (category?.title ?? "").toLowerCase();
  if (title.includes("academic") || title.includes("tutoring")) return "blue";
  if (title.includes("language") || title.includes("ielts")) return "amber";
  if (title.includes("quran") || title.includes("quraan") || title.includes("islamic")) return "emerald";
  if (title.includes("computer") || title.includes("coding") || title.includes("programming")) return "indigo";
  if (title.includes("video") || title.includes("photo") || title.includes("media") || title.includes("editing")) return "rose";

  const badge = (category?.badgeClassName ?? "").toLowerCase();
  if (badge.includes("emerald") || badge.includes("green")) return "emerald";
  if (badge.includes("indigo")) return "indigo";
  if (badge.includes("rose") || badge.includes("pink") || badge.includes("red")) return "rose";
  if (badge.includes("violet") || badge.includes("purple")) return "violet";
  if (badge.includes("teal") || badge.includes("cyan")) return "teal";
  if (badge.includes("blue") || badge.includes("sky")) return "blue";
  if (badge.includes("amber") || badge.includes("yellow")) return "amber";

  return "blue";
}

export function getCategoryTheme(
  category?: Partial<ProgramCategoryMeta> | null
): CategoryThemeStyles {
  return CATEGORY_THEMES[inferCategoryColorTheme(category)];
}

export const PROGRAM_ICONS: Record<ProgramIconKey, LucideIcon> = {
  book: BookOpen,
  brain: Brain,
  graduation: GraduationCap,
  code: Code2,
  laptop: Monitor,
  bot: Bot,
  chart: LineChart,
  video: Video,
  image: ImageIcon,
  calculator: Calculator,
  flask: FlaskConical,
  atom: Atom,
  dna: Dna,
  languages: Languages,
  landmark: Landmark,
  globe: Globe,
  palette: Palette,
  pen: PenTool,
  briefcase: Briefcase,
  award: Award,
};

export const PROGRAM_ICON_OPTIONS: Array<{
  key: ProgramIconKey;
  label: string;
  icon: LucideIcon;
}> = [
  { key: "graduation", label: "Academic", icon: GraduationCap },
  { key: "book", label: "Book / Quran", icon: BookOpen },
  { key: "languages", label: "Languages", icon: Languages },
  { key: "calculator", label: "Maths", icon: Calculator },
  { key: "flask", label: "Science", icon: FlaskConical },
  { key: "atom", label: "Chemistry", icon: Atom },
  { key: "dna", label: "Biology", icon: Dna },
  { key: "code", label: "Coding", icon: Code2 },
  { key: "laptop", label: "Computer", icon: Monitor },
  { key: "bot", label: "AI & Robotics", icon: Bot },
  { key: "chart", label: "Analytics", icon: LineChart },
  { key: "video", label: "Video", icon: Video },
  { key: "palette", label: "Design", icon: Palette },
  { key: "image", label: "Photo", icon: ImageIcon },
  { key: "brain", label: "Memory / Hifz", icon: Brain },
  { key: "pen", label: "Writing", icon: PenTool },
  { key: "landmark", label: "Humanities", icon: Landmark },
  { key: "globe", label: "Global", icon: Globe },
  { key: "briefcase", label: "Career", icon: Briefcase },
  { key: "award", label: "Exam Prep", icon: Award },
];

const DEFAULT_CATEGORY_ICON_KEYS: Record<string, ProgramIconKey> = {
  academic: "graduation",
  language: "languages",
  quran: "book",
  computer: "laptop",
  media: "video",
};

export function getProgramIcon(
  key?: ProgramIconKey | string | null,
  fallbackCategoryId?: string
): LucideIcon {
  if (key && key in PROGRAM_ICONS) {
    return PROGRAM_ICONS[key as ProgramIconKey];
  }
  const fallbackKey = fallbackCategoryId
    ? DEFAULT_CATEGORY_ICON_KEYS[fallbackCategoryId.toLowerCase()]
    : undefined;
  return fallbackKey ? PROGRAM_ICONS[fallbackKey] : GraduationCap;
}

export function getCategoryIcon(
  category?: Partial<ProgramCategoryMeta> | null
): LucideIcon {
  return getProgramIcon(category?.icon, category?.id);
}

export const CUSTOM_FIELD_ICONS: Record<CustomFieldIconKey, LucideIcon> = {
  check: CheckCircle2,
  award: Award,
  book: BookOpen,
  calendar: Calendar,
  clock: Clock3,
  file: FileText,
  globe: Globe,
  graduation: GraduationCap,
  target: Target,
  users: Users,
};

export const CUSTOM_FIELD_ICON_OPTIONS: Array<{
  key: CustomFieldIconKey;
  label: string;
  icon: LucideIcon;
}> = [
  { key: "check", label: "Check", icon: CheckCircle2 },
  { key: "award", label: "Award / Band", icon: Award },
  { key: "book", label: "Syllabus", icon: BookOpen },
  { key: "calendar", label: "Schedule", icon: Calendar },
  { key: "clock", label: "Duration", icon: Clock3 },
  { key: "file", label: "Mocks / PDF", icon: FileText },
  { key: "globe", label: "Exam Body", icon: Globe },
  { key: "graduation", label: "Boards", icon: GraduationCap },
  { key: "target", label: "Goal", icon: Target },
  { key: "users", label: "Format", icon: Users },
];

export function getCustomFieldIcon(
  key?: CustomFieldIconKey | string | null
): LucideIcon {
  if (key && key in CUSTOM_FIELD_ICONS) {
    return CUSTOM_FIELD_ICONS[key as CustomFieldIconKey];
  }
  return CheckCircle2;
}
