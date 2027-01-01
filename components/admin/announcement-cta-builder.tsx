"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ExternalLink,
  Globe,
  Link2,
  MessageCircle,
  Search,
} from "lucide-react";
import {
  ANNOUNCEMENT_CTA_OPTIONS,
  type AnnouncementCtaStyle,
} from "@/lib/announcements";
import {
  DEFAULT_PRIMARY_WA_NUMBER,
  DEFAULT_SECONDARY_WA_NUMBER,
  inferCategoryProgramType,
  inferProgramType,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import { getProgramHref } from "@/lib/program-seo";
import { getCourseCategoryHubHref } from "@/lib/seo-hubs";

type BuilderMode = "auto" | "site" | "whatsapp" | "custom";

interface SiteTargetOption {
  href: string;
  label: string;
  recommendedLabel: string;
  group: "Site Pages" | "Course Categories" | "Specific Programs & Courses";
  keywords: string;
}

interface AnnouncementCtaBuilderProps {
  title: string;
  ctaLabel: string;
  ctaHref: string;
  ctaStyle: AnnouncementCtaStyle | "";
  categories: ProgramCategoryMeta[];
  programs: Program[];
  onChange: (patch: {
    ctaLabel?: string;
    ctaHref?: string;
    ctaStyle?: AnnouncementCtaStyle | "";
  }) => void;
}

const STYLE_OPTIONS: Array<{
  id: AnnouncementCtaStyle;
  label: string;
  dotClass: string;
}> = [
  { id: "primary", label: "Navy", dotClass: "bg-primary dark:bg-accent" },
  { id: "accent", label: "Gold", dotClass: "bg-accent" },
  { id: "whatsapp", label: "WhatsApp Green", dotClass: "bg-emerald-600" },
];

function parseWhatsappHref(href: string): { number: string; text: string } | null {
  try {
    const url = new URL(href);
    const host = url.hostname.toLowerCase();
    if (host !== "wa.me" && host !== "api.whatsapp.com") {
      return null;
    }
    const digits =
      host === "wa.me"
        ? url.pathname.replace(/\D/g, "")
        : (url.searchParams.get("phone") ?? "").replace(/\D/g, "");
    const text = url.searchParams.get("text") ?? "";
    return { number: digits || DEFAULT_PRIMARY_WA_NUMBER, text };
  } catch {
    return null;
  }
}

function buildWhatsappHref(number: string, text: string): string {
  const digits = number.replace(/\D/g, "") || DEFAULT_PRIMARY_WA_NUMBER;
  const trimmed = text.trim();
  return trimmed
    ? `https://wa.me/${digits}?text=${encodeURIComponent(trimmed)}`
    : `https://wa.me/${digits}`;
}

function isValidHref(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getAnnouncementCtaButtonClasses(
  style?: AnnouncementCtaStyle | "" | null
): string {
  if (style === "whatsapp") {
    return "bg-emerald-600 text-white hover:bg-emerald-700";
  }
  if (style === "accent") {
    return "bg-accent text-primary hover:bg-accent-light";
  }
  return "bg-primary text-white hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light";
}

export function isWhatsappDestination(href?: string | null): boolean {
  if (!href) return false;
  return /^https?:\/\/(wa\.me|api\.whatsapp\.com)\b/i.test(href.trim());
}

export function AnnouncementCtaBuilder({
  title,
  ctaLabel,
  ctaHref,
  ctaStyle,
  categories,
  programs,
  onChange,
}: AnnouncementCtaBuilderProps) {
  const siteOptions = useMemo<SiteTargetOption[]>(() => {
    const map = new Map<string, SiteTargetOption>();

    for (const opt of ANNOUNCEMENT_CTA_OPTIONS) {
      map.set(opt.href, {
        href: opt.href,
        label: opt.label,
        recommendedLabel: opt.recommendedCtaLabel,
        group: "Site Pages",
        keywords: `${opt.label} ${opt.href} ${opt.recommendedCtaLabel}`.toLowerCase(),
      });
    }

    const catMap = new Map(categories.map((cat) => [cat.id, cat]));

    for (const cat of categories) {
      if (cat.isArchived) continue;
      if (inferCategoryProgramType(cat) !== "course") continue;
      const href =
        getCourseCategoryHubHref(cat.id) ??
        `/courses?category=${encodeURIComponent(cat.id)}`;
      if (!map.has(href)) {
        map.set(href, {
          href,
          label: `Category: ${cat.title}`,
          recommendedLabel: `Explore ${cat.title}`,
          group: "Course Categories",
          keywords: `${cat.title} ${cat.id} category courses`.toLowerCase(),
        });
      }
    }

    for (const program of programs) {
      if (program.isArchived || program.isDraft) continue;
      const meta = catMap.get(program.category);
      const type = inferProgramType(program, meta);
      const href = getProgramHref(program, meta, programs);
      if (!map.has(href)) {
        map.set(href, {
          href,
          label: `${type === "tutoring" ? "Tutoring" : "Course"}: ${program.title}`,
          recommendedLabel:
            type === "tutoring"
              ? `Explore ${program.title}`
              : `View ${program.title}`,
          group: "Specific Programs & Courses",
          keywords: `${program.title} ${program.id} ${program.category} ${type}`.toLowerCase(),
        });
      }
    }

    return Array.from(map.values());
  }, [categories, programs]);

  const inferMode = (href: string, label: string): BuilderMode => {
    const cleanHref = href.trim();
    if (!cleanHref && !label.trim()) return "auto";
    if (parseWhatsappHref(cleanHref)) return "whatsapp";
    if (siteOptions.some((opt) => opt.href === cleanHref)) return "site";
    return "custom";
  };

  const [mode, setMode] = useState<BuilderMode>(() =>
    inferMode(ctaHref, ctaLabel)
  );
  const [siteQuery, setSiteQuery] = useState("");
  const [waNumber, setWaNumber] = useState(
    () => parseWhatsappHref(ctaHref)?.number ?? DEFAULT_PRIMARY_WA_NUMBER
  );
  const [waMessage, setWaMessage] = useState(
    () => parseWhatsappHref(ctaHref)?.text ?? ""
  );

  // Sync mode smoothly when admin switches between editing different announcements
  useEffect(() => {
    const parsedWa = parseWhatsappHref(ctaHref);
    if (parsedWa) {
      setWaNumber(parsedWa.number);
      setWaMessage(parsedWa.text);
      setMode("whatsapp");
      return;
    }
    if (!ctaHref.trim() && !ctaLabel.trim()) {
      setMode("auto");
      return;
    }
    if (siteOptions.some((opt) => opt.href === ctaHref.trim())) {
      setMode("site");
      return;
    }
    setMode("custom");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctaHref === "", siteOptions.length]);

  const filteredSiteOptions = useMemo(() => {
    const q = siteQuery.trim().toLowerCase();
    if (!q) return siteOptions;
    return siteOptions.filter((opt) => opt.keywords.includes(q));
  }, [siteOptions, siteQuery]);

  const groupedSiteOptions = useMemo(() => {
    const groups: Array<{
      name: SiteTargetOption["group"];
      items: SiteTargetOption[];
    }> = [
      { name: "Site Pages", items: [] },
      { name: "Course Categories", items: [] },
      { name: "Specific Programs & Courses", items: [] },
    ];
    for (const opt of filteredSiteOptions) {
      const target = groups.find((g) => g.name === opt.group);
      target?.items.push(opt);
    }
    return groups.filter((g) => g.items.length > 0);
  }, [filteredSiteOptions]);

  const switchMode = (nextMode: BuilderMode) => {
    setMode(nextMode);
    if (nextMode === "auto") {
      onChange({ ctaLabel: "", ctaHref: "", ctaStyle: "" });
      return;
    }
    if (nextMode === "whatsapp") {
      const defaultMsg =
        waMessage.trim() ||
        `Hello Scholarlink, I saw your update${title.trim() ? ` "${title.trim()}"` : ""} and would like more details.`;
      setWaMessage(defaultMsg);
      onChange({
        ctaLabel: ctaLabel.trim() || "Inquire on WhatsApp",
        ctaHref: buildWhatsappHref(waNumber, defaultMsg),
        ctaStyle: ctaStyle || "whatsapp",
      });
      return;
    }
    if (nextMode === "site" && !siteOptions.some((o) => o.href === ctaHref)) {
      const first = siteOptions[1] ?? siteOptions[0];
      if (first) {
        onChange({
          ctaHref: first.href,
          ctaLabel: ctaLabel.trim() || first.recommendedLabel,
          ctaStyle: ctaStyle || "primary",
        });
      }
      return;
    }
    if (nextMode === "custom" && !ctaStyle) {
      onChange({ ctaStyle: "primary" });
    }
  };

  const hrefValid = isValidHref(ctaHref);
  const previewIsAuto = mode === "auto" || (!ctaLabel.trim() && !ctaHref.trim());
  const previewLabel = previewIsAuto
    ? "Inquire on WhatsApp"
    : ctaLabel.trim() || "Button Label";
  const previewStyle: AnnouncementCtaStyle = previewIsAuto
    ? "accent"
    : ctaStyle || (isWhatsappDestination(ctaHref) ? "whatsapp" : "primary");
  const previewShowsWhatsappIcon =
    previewIsAuto ||
    previewStyle === "whatsapp" ||
    isWhatsappDestination(ctaHref);

  return (
    <div className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-3.5 dark:border-white/10 dark:bg-[#0b0b0f] sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary dark:text-accent">
          Action Button (CTA)
        </p>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Shown cleanly below the message
        </span>
      </div>

      {/* 4-Mode Segmented Selector */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {(
          [
            { id: "auto", label: "Auto WhatsApp", icon: MessageCircle },
            { id: "site", label: "Site / Course", icon: Globe },
            { id: "whatsapp", label: "Custom WA", icon: MessageCircle },
            { id: "custom", label: "Custom URL", icon: Link2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchMode(tab.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                active
                  ? "border-primary bg-primary text-white shadow-sm dark:border-accent dark:bg-accent dark:text-primary"
                  : "border-slate-200 bg-white text-slate-600 hover:border-primary/40 hover:text-primary dark:border-white/15 dark:bg-[#14141a] dark:text-slate-300"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Mode 1: Auto WhatsApp */}
      {mode === "auto" ? (
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Automatically displays a gold{" "}
          <strong className="text-primary dark:text-white">
            Inquire on WhatsApp
          </strong>{" "}
          button pre-filled with this announcement&apos;s headline.
        </p>
      ) : null}

      {/* Mode 2: Searchable Site Page / Category / Program Picker */}
      {mode === "site" ? (
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="form-field w-full pl-9 text-xs"
              placeholder="Search any page, category, course, or tutoring subject..."
              value={siteQuery}
              onChange={(e) => setSiteQuery(e.target.value)}
            />
          </div>

          <div className="max-h-48 space-y-2.5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 dark:border-white/10 dark:bg-[#111115]">
            {groupedSiteOptions.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                No matching pages. Switch to <strong>Custom URL</strong> to paste
                any link.
              </p>
            ) : (
              groupedSiteOptions.map((group) => (
                <div key={group.name}>
                  <p className="px-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {group.name}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((opt) => {
                      const selected = ctaHref === opt.href;
                      return (
                        <button
                          key={opt.href}
                          type="button"
                          onClick={() => {
                            const prevOpt = siteOptions.find(
                              (o) => o.href === ctaHref
                            );
                            const shouldAutoLabel =
                              !ctaLabel.trim() ||
                              (prevOpt &&
                                ctaLabel.trim() === prevOpt.recommendedLabel);
                            onChange({
                              ctaHref: opt.href,
                              ctaLabel: shouldAutoLabel
                                ? opt.recommendedLabel
                                : ctaLabel,
                            });
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                            selected
                              ? "bg-primary/10 font-bold text-primary dark:bg-accent/15 dark:text-accent"
                              : "font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
                          }`}
                        >
                          <span className="min-w-0 truncate">{opt.label}</span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            <code className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-white/10 dark:text-slate-400 sm:inline">
                              {opt.href}
                            </code>
                            {selected ? (
                              <Check className="h-3.5 w-3.5 text-primary dark:text-accent" />
                            ) : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* Mode 3: Custom WhatsApp Message Builder */}
      {mode === "whatsapp" ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: "Primary Desk", digits: DEFAULT_PRIMARY_WA_NUMBER },
              { label: "Secondary Desk", digits: DEFAULT_SECONDARY_WA_NUMBER },
            ].map((preset) => {
              const active = waNumber === preset.digits;
              return (
                <button
                  key={preset.digits}
                  type="button"
                  onClick={() => {
                    setWaNumber(preset.digits);
                    onChange({
                      ctaHref: buildWhatsappHref(preset.digits, waMessage),
                    });
                  }}
                  className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 dark:border-white/15 dark:bg-[#14141a] dark:text-slate-300"
                  }`}
                >
                  {preset.label} (+{preset.digits})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                WhatsApp Number
              </label>
              <input
                type="text"
                className="form-field w-full text-xs"
                placeholder="923310207775"
                value={waNumber}
                onChange={(e) => {
                  const next = e.target.value;
                  setWaNumber(next);
                  onChange({ ctaHref: buildWhatsappHref(next, waMessage) });
                }}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Pre-Filled Message
              </label>
              <input
                type="text"
                className="form-field w-full text-xs"
                placeholder="e.g., Hello! I want to register for the Spoken English batch."
                value={waMessage}
                onChange={(e) => {
                  const next = e.target.value;
                  setWaMessage(next);
                  onChange({ ctaHref: buildWhatsappHref(waNumber, next) });
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* Mode 4: Freeform Custom URL / Path */}
      {mode === "custom" ? (
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Destination Path or External URL *
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              className="form-field w-full font-mono text-xs"
              placeholder="/become-a-tutor or https://forms.gle/..."
              value={ctaHref}
              onChange={(e) => onChange({ ctaHref: e.target.value })}
            />
            {ctaHref.trim() && hrefValid ? (
              <a
                href={ctaHref.trim()}
                target="_blank"
                rel="noopener noreferrer"
                title="Test link in new tab"
                className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-[#14141a] dark:text-accent"
              >
                <span>Test</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
          {!hrefValid ? (
            <p className="mt-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
              Start with <code>/</code> for an internal page or{" "}
              <code>https://</code> for an external link.
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Paste any site route, Google Form, Zoom link, YouTube video, or
              PDF URL.
            </p>
          )}
        </div>
      ) : null}

      {/* Shared Button Label & Color Style (for non-auto modes) */}
      {mode !== "auto" ? (
        <div className="grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-3 dark:border-white/10 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Button Label *
            </label>
            <input
              type="text"
              className="form-field w-full text-xs"
              placeholder="e.g., Become a Tutor, Reserve Seat"
              value={ctaLabel}
              onChange={(e) => onChange({ ctaLabel: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Button Style
            </label>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {STYLE_OPTIONS.map((styleOpt) => {
                const active = previewStyle === styleOpt.id;
                return (
                  <button
                    key={styleOpt.id}
                    type="button"
                    onClick={() => onChange({ ctaStyle: styleOpt.id })}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                      active
                        ? "border-primary bg-primary/10 text-primary dark:border-accent dark:bg-accent/15 dark:text-accent"
                        : "border-slate-200 bg-white text-slate-600 dark:border-white/15 dark:bg-[#14141a] dark:text-slate-300"
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${styleOpt.dotClass}`}
                    />
                    <span>{styleOpt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Live Mini Preview */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-[#111115]">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Live Button Preview
          </p>
          {ctaHref.trim() && mode !== "auto" ? (
            <p className="mt-0.5 max-w-[230px] truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
              → {ctaHref.trim()}
            </p>
          ) : null}
        </div>
        <span
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition ${getAnnouncementCtaButtonClasses(
            previewStyle
          )}`}
        >
          {previewShowsWhatsappIcon ? (
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
          ) : null}
          <span>{previewLabel}</span>
          {!previewShowsWhatsappIcon ? (
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          ) : null}
        </span>
      </div>
    </div>
  );
}
