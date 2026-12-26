"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  FileText,
  GraduationCap,
  Link2,
  Loader2,
  PlayCircle,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  getYouTubeEmbedUrl,
  TUTOR_CURRICULA_OPTIONS,
  type TutorCustomHighlight,
  type TutorCvImage,
  type TutorEducationEntry,
} from "@/lib/tutors";
import { cn } from "@/lib/utils";

export interface TutorPortfolioValues {
  cvImages: TutorCvImage[];
  introVideoUrl: string;
  curricula: string[];
  teachingHighlightsText: string;
  education: TutorEducationEntry[];
  customHighlights: TutorCustomHighlight[];
  showPhonePublicly: boolean;
  showEmailPublicly: boolean;
  linkedinUrl: string;
  portfolioUrl: string;
}

interface TutorPortfolioFieldsProps {
  values: TutorPortfolioValues;
  onChange: (patch: Partial<TutorPortfolioValues>) => void;
  onUploadCvImage: (file: File) => Promise<TutorCvImage | null>;
  hasPhone: boolean;
  hasEmail: boolean;
}

function SectionCard({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle: string;
  badge?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-300/80 bg-[#f8fafc] dark:border-white/12 dark:bg-[#09090b]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-100/70 dark:hover:bg-white/[0.03]"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-extrabold text-primary dark:text-white">
              {title}
            </p>
            {badge ? (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary dark:bg-accent/15 dark:text-accent">
                {badge}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
            {subtitle}
          </p>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-500 transition-transform dark:text-slate-400",
            open ? "rotate-180" : ""
          )}
        />
      </button>

      {open ? (
        <div className="space-y-4 border-t border-slate-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#111115]">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function TutorPortfolioFields({
  values,
  onChange,
  onUploadCvImage,
  hasPhone,
  hasEmail,
}: TutorPortfolioFieldsProps) {
  const cvInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);

  const toggleCurriculum = (board: string) => {
    const exists = values.curricula.includes(board);
    onChange({
      curricula: exists
        ? values.curricula.filter((item) => item !== board)
        : [...values.curricula, board].slice(0, 10),
    });
  };

  const handleCvSelected = async (file: File) => {
    setCvError(null);
    if (!file.type.startsWith("image/")) {
      setCvError("Please upload a JPG, PNG, or WebP image of your CV.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCvError("Each CV image must be under 5 MB.");
      return;
    }
    if (values.cvImages.length >= 2) {
      setCvError("Maximum 2 CV images allowed.");
      return;
    }

    setUploadingCv(true);
    try {
      const uploaded = await onUploadCvImage(file);
      if (uploaded) {
        onChange({
          cvImages: [
            ...values.cvImages,
            {
              ...uploaded,
              label:
                uploaded.label || `CV Page ${values.cvImages.length + 1}`,
            },
          ].slice(0, 2),
        });
      }
    } catch (err) {
      setCvError(err instanceof Error ? err.message : "CV upload failed.");
    } finally {
      setUploadingCv(false);
    }
  };

  const highlightCount = values.teachingHighlightsText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean).length;

  const isVideoValid = Boolean(
    values.introVideoUrl.trim() && getYouTubeEmbedUrl(values.introVideoUrl)
  );

  return (
    <div className="space-y-3">
      {/* 1. CV Images & Intro Video */}
      <SectionCard
        title="CV Image(s) & Intro Video"
        subtitle="Upload up to 2 compact CV images (opens in a zoomable viewer) and an optional YouTube intro clip."
        badge={
          values.cvImages.length > 0
            ? `${values.cvImages.length} CV ${values.cvImages.length === 1 ? "page" : "pages"}`
            : undefined
        }
        defaultOpen
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-primary dark:text-slate-200">
              CV / Resume Images (Max 2 · Auto-compressed WebP)
            </label>
            <input
              ref={cvInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleCvSelected(file);
                }
                e.target.value = "";
              }}
            />
            {values.cvImages.length < 2 ? (
              <button
                type="button"
                disabled={uploadingCv}
                onClick={() => cvInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-primary-light disabled:opacity-60 dark:bg-accent dark:text-primary"
              >
                {uploadingCv ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>
                  {uploadingCv
                    ? "Uploading..."
                    : values.cvImages.length === 0
                      ? "Upload CV Image"
                      : "Add Page 2"}
                </span>
              </button>
            ) : null}
          </div>

          {values.cvImages.length > 0 ? (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {values.cvImages.map((img, idx) => (
                <div
                  key={`${img.url}-${idx}`}
                  className="overflow-hidden rounded-xl border border-slate-300/80 bg-[#f8fafc] dark:border-white/15 dark:bg-[#18181f]"
                >
                  <div className="relative h-28 w-full overflow-hidden bg-slate-200 dark:bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.label || `CV Page ${idx + 1}`}
                      className="h-full w-full object-cover object-top"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          cvImages: values.cvImages.filter((_, i) => i !== idx),
                        })
                      }
                      aria-label="Remove CV image"
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/75 text-white transition hover:bg-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 p-2.5">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-primary dark:text-accent" />
                    <input
                      type="text"
                      maxLength={40}
                      value={img.label ?? ""}
                      onChange={(e) => {
                        const next = [...values.cvImages];
                        next[idx] = { ...next[idx], label: e.target.value };
                        onChange({ cvImages: next });
                      }}
                      placeholder={`CV Page ${idx + 1}`}
                      className="w-full rounded-lg border border-slate-300/80 bg-white px-2 py-1 text-xs font-semibold text-primary focus:border-primary focus:outline-none dark:border-white/15 dark:bg-[#09090b] dark:text-slate-100"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 rounded-xl border border-dashed border-slate-300 bg-[#f8fafc] px-4 py-3 text-xs text-slate-600 dark:border-white/15 dark:bg-white/[0.02] dark:text-slate-400">
              No CV uploaded yet. Tip: export or screenshot your 1-page CV as an image so parents can preview it cleanly in a zoomable card.
            </p>
          )}

          {cvError ? (
            <p className="mt-2 text-xs font-semibold text-red-700 dark:text-red-400">
              {cvError}
            </p>
          ) : null}
        </div>

        {/* Intro Video URL */}
        <div className="border-t border-slate-200/80 pt-4 dark:border-white/10">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-slate-200">
              <PlayCircle className="h-3.5 w-3.5 text-accent-dark dark:text-accent" />
              <span>Intro / Demo Video (YouTube Link, Optional)</span>
            </label>
            {isVideoValid ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Valid link</span>
              </span>
            ) : null}
          </div>
          <input
            type="url"
            value={values.introVideoUrl}
            onChange={(e) => onChange({ introVideoUrl: e.target.value })}
            placeholder="https://youtu.be/... or https://youtube.com/shorts/..."
            className="form-field w-full"
          />
        </div>
      </SectionCard>

      {/* 2. Boards, Teaching Highlights & Education */}
      <SectionCard
        title="Boards, Class Highlights & Education"
        subtitle="Showcase exam boards, teaching approach bullets, academic degrees, and custom stat tiles."
        badge={
          values.curricula.length + values.education.length + values.customHighlights.length > 0
            ? "Customized"
            : undefined
        }
      >
        {/* Boards & Curricula Chips */}
        <div>
          <label className="mb-2 block text-xs font-bold text-primary dark:text-slate-200">
            Boards &amp; Curricula Taught
          </label>
          <div className="flex flex-wrap gap-1.5">
            {TUTOR_CURRICULA_OPTIONS.map((board) => {
              const selected = values.curricula.includes(board);
              return (
                <button
                  key={board}
                  type="button"
                  onClick={() => toggleCurriculum(board)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-[11px] font-bold transition",
                    selected
                      ? "border-primary bg-primary text-white dark:border-accent dark:bg-accent dark:text-primary"
                      : "border-slate-300 bg-white text-slate-700 hover:border-primary/60 dark:border-white/15 dark:bg-[#09090b] dark:text-slate-300"
                  )}
                >
                  {board}
                </button>
              );
            })}
          </div>
        </div>

        {/* Teaching Approach Highlights */}
        <div className="border-t border-slate-200/80 pt-4 dark:border-white/10">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-primary dark:text-slate-200">
              How Your Classes Work (1 point per line · Max 5)
            </label>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {Math.min(highlightCount, 5)} / 5
            </span>
          </div>
          <textarea
            rows={3}
            value={values.teachingHighlightsText}
            onChange={(e) => onChange({ teachingHighlightsText: e.target.value })}
            placeholder={
              "Weekly timed past-paper drills with examiner marking tips\nShared digital whiteboard notes after every class\nMonthly progress check-ins with parents"
            }
            className="form-field w-full resize-y"
          />
        </div>

        {/* Education & Certifications */}
        <div className="border-t border-slate-200/80 pt-4 dark:border-white/10">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-slate-200">
              <GraduationCap className="h-3.5 w-3.5 text-primary dark:text-accent" />
              <span>Education &amp; Certifications (Max 5)</span>
            </label>
            {values.education.length < 5 ? (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    education: [
                      ...values.education,
                      { title: "", institution: "", year: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-accent"
              >
                <Plus className="h-3 w-3" />
                <span>Add Entry</span>
              </button>
            ) : null}
          </div>

          {values.education.length > 0 ? (
            <div className="space-y-2.5">
              {values.education.map((entry, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200/90 bg-[#f8fafc] p-3 dark:border-white/10 dark:bg-[#09090b] sm:grid-cols-12"
                >
                  <input
                    type="text"
                    value={entry.title}
                    onChange={(e) => {
                      const next = [...values.education];
                      next[idx] = { ...next[idx], title: e.target.value };
                      onChange({ education: next });
                    }}
                    placeholder="Degree / Certificate (e.g., MPhil Physics)"
                    className="form-field sm:col-span-5"
                  />
                  <input
                    type="text"
                    value={entry.institution ?? ""}
                    onChange={(e) => {
                      const next = [...values.education];
                      next[idx] = { ...next[idx], institution: e.target.value };
                      onChange({ education: next });
                    }}
                    placeholder="University / Institute"
                    className="form-field sm:col-span-4"
                  />
                  <div className="flex items-center gap-1.5 sm:col-span-3">
                    <input
                      type="text"
                      value={entry.year ?? ""}
                      onChange={(e) => {
                        const next = [...values.education];
                        next[idx] = { ...next[idx], year: e.target.value };
                        onChange({ education: next });
                      }}
                      placeholder="Year"
                      className="form-field w-full"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          education: values.education.filter((_, i) => i !== idx),
                        })
                      }
                      aria-label="Remove education entry"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-500 transition hover:border-red-300 hover:text-red-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Custom Profile Stat / Highlight Tiles (Max 4) */}
        <div className="border-t border-slate-200/80 pt-4 dark:border-white/10">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-primary dark:text-slate-200">
              Custom Highlights / Stats (Max 4)
            </label>
            {values.customHighlights.length < 4 ? (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    customHighlights: [
                      ...values.customHighlights,
                      { label: "", value: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-accent"
              >
                <Plus className="h-3 w-3" />
                <span>Add Stat</span>
              </button>
            ) : null}
          </div>

          {values.customHighlights.length > 0 ? (
            <div className="space-y-2">
              {values.customHighlights.map((stat, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200/90 bg-[#f8fafc] p-2.5 dark:border-white/10 dark:bg-[#09090b] sm:grid-cols-12"
                >
                  <input
                    type="text"
                    maxLength={48}
                    value={stat.label}
                    onChange={(e) => {
                      const next = [...values.customHighlights];
                      next[idx] = { ...next[idx], label: e.target.value };
                      onChange({ customHighlights: next });
                    }}
                    placeholder="Label (e.g., Students Mentored)"
                    className="form-field sm:col-span-5"
                  />
                  <div className="flex items-center gap-1.5 sm:col-span-7">
                    <input
                      type="text"
                      maxLength={80}
                      value={stat.value}
                      onChange={(e) => {
                        const next = [...values.customHighlights];
                        next[idx] = { ...next[idx], value: e.target.value };
                        onChange({ customHighlights: next });
                      }}
                      placeholder="Value (e.g., 150+ across UK & GCC)"
                      className="form-field w-full"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          customHighlights: values.customHighlights.filter(
                            (_, i) => i !== idx
                          ),
                        })
                      }
                      aria-label="Remove stat"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-500 transition hover:border-red-300 hover:text-red-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </SectionCard>

      {/* 3. Public Contact Visibility & External Links */}
      <SectionCard
        title="Public Contact Visibility & Links"
        subtitle="Choose whether to display your phone/WhatsApp, email, LinkedIn, or portfolio on your public page."
        badge={
          values.showPhonePublicly || values.showEmailPublicly
            ? "Direct contact on"
            : "Private"
        }
      >
        <div className="space-y-2.5">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200/90 bg-[#f8fafc] p-3 dark:border-white/10 dark:bg-[#09090b]">
            <input
              type="checkbox"
              checked={values.showPhonePublicly}
              onChange={(e) => onChange({ showPhonePublicly: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <span className="text-xs leading-snug">
              <span className="block font-bold text-primary dark:text-white">
                Show my Phone &amp; WhatsApp publicly
              </span>
              <span className="mt-0.5 block text-[11px] text-slate-600 dark:text-slate-400">
                {hasPhone
                  ? "Adds direct WhatsApp and Call buttons on your profile page using your listed number."
                  : "Enter your phone number in the contact fields above for this button to appear."}
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200/90 bg-[#f8fafc] p-3 dark:border-white/10 dark:bg-[#09090b]">
            <input
              type="checkbox"
              checked={values.showEmailPublicly}
              onChange={(e) => onChange({ showEmailPublicly: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <span className="text-xs leading-snug">
              <span className="block font-bold text-primary dark:text-white">
                Show my Email publicly
              </span>
              <span className="mt-0.5 block text-[11px] text-slate-600 dark:text-slate-400">
                {hasEmail
                  ? "Adds a direct Email button on your profile page using your listed display email."
                  : "Enter a display email above for this button to appear."}
              </span>
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-4 dark:border-white/10 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-slate-200">
              <Link2 className="h-3.5 w-3.5" />
              <span>LinkedIn Profile (Optional)</span>
            </label>
            <input
              type="url"
              value={values.linkedinUrl}
              onChange={(e) => onChange({ linkedinUrl: e.target.value })}
              placeholder="https://linkedin.com/in/..."
              className="form-field w-full"
            />
          </div>

          <div>
            <label className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-slate-200">
              <Link2 className="h-3.5 w-3.5" />
              <span>Portfolio / Website (Optional)</span>
            </label>
            <input
              type="url"
              value={values.portfolioUrl}
              onChange={(e) => onChange({ portfolioUrl: e.target.value })}
              placeholder="https://..."
              className="form-field w-full"
            />
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
