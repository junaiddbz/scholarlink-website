"use client";

import { useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  ExternalLink,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  MessageCircle,
  Monitor,
  Phone,
  PlayCircle,
  Share2,
  Star,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { TutorCvViewer } from "@/components/tutors/tutor-cv-viewer";
import {
  inferProgramType,
  type Program,
  type ProgramCategoryMeta,
} from "@/lib/programs";
import type { ReviewItem } from "@/lib/reviews";
import { getTutorReviewStats } from "@/lib/tutor-reviews";
import {
  getTutorDegree,
  getTutorGroupLabel,
  getTutorImage,
  getTutorName,
  getTutorRole,
  getYouTubeEmbedUrl,
  isLeadTutor,
  type TutorMember,
} from "@/lib/tutors";
import { cn } from "@/lib/utils";

interface TutorProfileViewProps {
  tutor: TutorMember;
  programs: Program[];
  categories: ProgramCategoryMeta[];
  reviews: ReviewItem[];
}

function getFirstDisplayName(fullName: string): string {
  const cleaned = fullName
    .replace(/^(ms|mr|mrs|dr|prof|sir|miss)\.?\s+/i, "")
    .trim();
  return cleaned.split(/\s+/)[0] || fullName;
}

function formatPhoneDigitsForWhatsApp(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export function TutorProfileView({
  tutor,
  programs,
  categories,
  reviews,
}: TutorProfileViewProps) {
  const [copied, setCopied] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const name = getTutorName(tutor);
  const firstName = getFirstDisplayName(name);
  const role = getTutorRole(tutor);
  const degree = tutor.degree?.trim() || "";
  const bio = tutor.bio?.trim() || "";
  const image = getTutorImage(tutor);
  const lead = isLeadTutor(tutor);
  const expertise = (tutor.expertise ?? []).filter(Boolean);
  const languages = (tutor.languages ?? []).filter(Boolean);
  const availability = tutor.availability?.trim() || "";
  const curricula = (tutor.curricula ?? []).filter(Boolean);
  const teachingHighlights = (tutor.teachingHighlights ?? []).filter(Boolean);
  const education = (tutor.education ?? []).filter((e) => e.title?.trim());
  const customHighlights = (tutor.customHighlights ?? []).filter(
    (h) => h.label?.trim() && h.value?.trim()
  );
  const cvImages = (tutor.cvImages ?? []).filter((c) => c.url?.trim());
  const introEmbedUrl = getYouTubeEmbedUrl(tutor.introVideoUrl);

  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));

  const assignedPrograms = programs.filter(
    (program) =>
      !program.isArchived &&
      !program.isDraft &&
      Array.isArray(program.tutorIds) &&
      program.tutorIds.includes(tutor.id)
  );

  const reviewStats = getTutorReviewStats(tutor, reviews);
  const matchedReviews = reviewStats.reviews;
  const visibleReviews = showAllReviews
    ? matchedReviews
    : matchedReviews.slice(0, 2);

  const requestHref = `/request-tutor?source=tutor-profile&tutorId=${encodeURIComponent(
    tutor.id
  )}&tutorName=${encodeURIComponent(name)}`;

  // Opt-in tutor-controlled direct contact (never falls back to generic academy WhatsApp)
  const cleanPhone =
    tutor.phone && tutor.phone.trim().toLowerCase() !== "inquire"
      ? tutor.phone.trim()
      : "";
  const cleanEmail = tutor.email?.trim() || "";

  const canShowPhone = Boolean(
    cleanPhone &&
      (tutor.showPhonePublicly === true ||
        tutor.contactPreference === "whatsapp")
  );
  const canShowEmail = Boolean(
    cleanEmail &&
      (tutor.showEmailPublicly === true || tutor.contactPreference === "email")
  );
  const phoneDigits = canShowPhone
    ? formatPhoneDigitsForWhatsApp(cleanPhone)
    : "";
  const directWhatsappHref =
    phoneDigits.length >= 7
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
          `Assalam o Alaikum ${name}, I found your profile on Scholarlink Online Tutors and would like to inquire about classes.`
        )}`
      : null;

  const linkedinUrl = tutor.socialLinks?.linkedin?.trim() || null;
  const portfolioUrl = tutor.socialLinks?.portfolio?.trim() || null;
  const hasAnyDirectContact = Boolean(
    canShowPhone || canShowEmail || linkedinUrl || portfolioUrl
  );

  // Build non-empty At-a-Glance Credential tiles (zero filler rows!)
  const credentialItems: {
    key: string;
    label: string;
    value: string;
    icon: React.ReactNode;
  }[] = [
    ...(degree
      ? [
          {
            key: "degree",
            label: "Qualification",
            value: degree,
            icon: <GraduationCap className="h-3.5 w-3.5 text-primary dark:text-accent" />,
          },
        ]
      : [
          {
            key: "degree",
            label: "Qualification",
            value: getTutorDegree(tutor),
            icon: <GraduationCap className="h-3.5 w-3.5 text-primary dark:text-accent" />,
          },
        ]),
    ...(languages.length > 0
      ? [
          {
            key: "languages",
            label: "Languages",
            value: languages.join(", "),
            icon: <Globe className="h-3.5 w-3.5 text-primary dark:text-accent" />,
          },
        ]
      : []),
    ...(tutor.experienceYears
      ? [
          {
            key: "experience",
            label: "Experience",
            value: `${tutor.experienceYears}+ years`,
            icon: <Award className="h-3.5 w-3.5 text-primary dark:text-accent" />,
          },
        ]
      : []),
    ...(availability
      ? [
          {
            key: "availability",
            label: "Availability",
            value: availability,
            icon: <Clock3 className="h-3.5 w-3.5 text-primary dark:text-accent" />,
          },
        ]
      : []),
  ];

  const hasTeachingCardContent = Boolean(
    bio ||
      expertise.length > 0 ||
      curricula.length > 0 ||
      teachingHighlights.length > 0
  );

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/tutors/${encodeURIComponent(tutor.id)}`
        : `/tutors/${encodeURIComponent(tutor.id)}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${name} — ${role} | Scholarlink Online Tutors`,
          text: `${name} (${degree || role}) at Scholarlink Online Tutors.`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported — fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const renderDirectContactButtons = (compact = false) => {
    if (!hasAnyDirectContact) return null;
    return (
      <div className={cn("flex flex-wrap gap-2", compact ? "mt-2.5" : "mt-3")}>
        {canShowPhone && directWhatsappHref ? (
          <a
            href={directWhatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-600/35 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span>WhatsApp</span>
          </a>
        ) : null}
        {canShowPhone ? (
          <a
            href={`tel:${cleanPhone.replace(/\s+/g, "")}`}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-[#f4f7fb] px-3 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-100"
          >
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span>Call</span>
          </a>
        ) : null}
        {canShowEmail ? (
          <a
            href={`mailto:${cleanEmail}`}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-[#f4f7fb] px-3 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-100"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span>Email</span>
          </a>
        ) : null}
        {linkedinUrl ? (
          <a
            href={linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
          >
            <Linkedin className="h-3.5 w-3.5 shrink-0" />
            <span>LinkedIn</span>
          </a>
        ) : null}
        {portfolioUrl ? (
          <a
            href={portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span>Portfolio</span>
          </a>
        ) : null}
      </div>
    );
  };

  return (
    <>
      {/* 1. Compact Profile Header (Identity only — Degree/Languages live cleanly in Credentials once) */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#001d3d] text-white dark:bg-[#050507]">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_18%,rgba(234,170,0,0.14),transparent_44%),radial-gradient(circle_at_12%_85%,rgba(56,189,248,0.11),transparent_42%)]"
          aria-hidden="true"
        />

        <div
          style={
            {
              "--safe-top": "max(0.625rem, env(safe-area-inset-top))",
            } as CSSProperties
          }
          className="relative z-10 mx-auto max-w-7xl px-4 pb-6 pt-[calc(4.5rem+var(--safe-top))] sm:px-6 sm:pb-10 sm:pt-28 lg:px-8 lg:pb-12"
        >
          {/* Top Bar: Back + Share */}
          <div className="mb-4 flex items-center justify-between gap-2 sm:mb-6">
            <Link
              href="/tutors"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-100 backdrop-blur-sm transition hover:border-white/30 hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Tutors</span>
            </Link>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Share tutor profile"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-100 backdrop-blur-sm transition hover:border-accent/60 hover:bg-white/15 hover:text-accent"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>

          {/* Identity Block */}
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full ring-2 ring-accent/70 shadow-lg sm:h-24 sm:w-24">
              <Image
                src={image}
                alt={name}
                fill
                priority
                sizes="(max-width: 640px) 64px, 96px"
                className="object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                    lead
                      ? "bg-accent/20 text-accent"
                      : "bg-sky-400/20 text-sky-200"
                  )}
                >
                  {getTutorGroupLabel(tutor.group)}
                </span>

                {tutor.teachingMode ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                    <Monitor className="h-3 w-3 text-accent" />
                    <span>{tutor.teachingMode}</span>
                  </span>
                ) : null}

                {reviewStats.count > 0 && reviewStats.avgRating ? (
                  <a
                    href="#tutor-reviews"
                    className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent transition hover:bg-accent/25"
                  >
                    <Star className="h-3 w-3 fill-accent text-accent" />
                    <span>{reviewStats.avgRating.toFixed(1)}</span>
                    <span className="font-semibold text-slate-200">
                      ({reviewStats.count})
                    </span>
                  </a>
                ) : null}
              </div>

              <h1 className="mt-1.5 truncate font-display text-xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
                {name}
              </h1>
              <p className="mt-0.5 truncate text-xs font-bold text-accent sm:text-base">
                {role}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Mobile Single CTA + Opt-In Direct Contact Bar (Shown ONCE — never repeated at bottom) */}
      <div className="border-b border-slate-300/80 bg-white py-3 dark:border-white/10 dark:bg-[#09090b] lg:hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Link
            href={requestHref}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
          >
            <span>Request This Tutor</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          {renderDirectContactButtons(true)}
        </div>
      </div>

      {/* Main Logical Content Area */}
      <section className="bg-[#e9eff6] py-5 dark:bg-black sm:py-10 lg:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-7">
            {/* Left Main Flow */}
            <div className="space-y-4 sm:space-y-5 lg:col-span-8">
              {/* 3. Mobile-Only At-a-Glance Credentials Strip (Shown right at the top on mobile; on desktop these live in the sticky right card — ZERO duplication!) */}
              <div className="grid grid-cols-2 gap-2.5 lg:hidden">
                {credentialItems.map((item, idx) => {
                  const spanFull =
                    credentialItems.length % 2 === 1 &&
                    idx === credentialItems.length - 1;
                  return (
                    <div
                      key={item.key}
                      className={cn(
                        "rounded-xl border border-slate-300/85 bg-white p-3.5 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none",
                        spanFull ? "col-span-2" : ""
                      )}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {item.icon}
                        <span>{item.label}</span>
                      </div>
                      <p className="mt-1 text-xs font-bold leading-snug text-primary dark:text-white">
                        {item.value}
                      </p>
                    </div>
                  );
                })}
                {customHighlights.map((stat, idx) => (
                  <div
                    key={`m-stat-${stat.label}-${idx}`}
                    className="rounded-xl border border-slate-300/85 bg-white p-3.5 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-xs font-extrabold text-primary dark:text-white">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* 4. Unified Teaching Profile Card (Real Bio if present + Subjects + Boards + Class Highlights — 1 clean card instead of 4!) */}
              {hasTeachingCardContent ? (
                <div className="rounded-2xl border border-slate-300/80 bg-white p-4 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:p-6">
                  {bio ? (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                        About {firstName}
                      </p>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {bio}
                      </p>
                    </div>
                  ) : null}

                  {expertise.length > 0 ? (
                    <div
                      className={cn(
                        bio
                          ? "mt-4 border-t border-slate-200/80 pt-4 dark:border-white/10"
                          : ""
                      )}
                    >
                      <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Subjects & Specialties
                      </h2>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {expertise.map((item) => (
                          <span
                            key={item}
                            className="rounded-full border border-slate-200/90 bg-slate-50 px-3 py-1 text-xs font-semibold text-primary dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {curricula.length > 0 ? (
                    <div
                      className={cn(
                        bio || expertise.length > 0
                          ? "mt-4 border-t border-slate-200/80 pt-4 dark:border-white/10"
                          : ""
                      )}
                    >
                      <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Boards & Curricula
                      </h2>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {curricula.map((board) => (
                          <span
                            key={board}
                            className="rounded-full border border-primary/20 bg-primary/[0.05] px-3 py-1 text-xs font-bold text-primary dark:border-accent/30 dark:bg-accent/10 dark:text-accent"
                          >
                            {board}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {teachingHighlights.length > 0 ? (
                    <div
                      className={cn(
                        bio || expertise.length > 0 || curricula.length > 0
                          ? "mt-4 border-t border-slate-200/80 pt-4 dark:border-white/10"
                          : ""
                      )}
                    >
                      <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        How Classes Work
                      </h2>
                      <ul className="mt-2.5 space-y-2">
                        {teachingHighlights.map((point, idx) => (
                          <li
                            key={`${point}-${idx}`}
                            className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* 5. Proof Modules (Only rendered if tutor uploaded them) */}
              {cvImages.length > 0 ? (
                <TutorCvViewer tutorName={name} cvImages={cvImages} />
              ) : null}

              {education.length > 0 ? (
                <div className="rounded-2xl border border-slate-300/80 bg-white p-4 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:p-6">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                    Background
                  </p>
                  <h2 className="mt-0.5 font-display text-base font-extrabold text-primary dark:text-white sm:text-lg">
                    Education & Certifications
                  </h2>
                  <ol className="mt-3 divide-y divide-slate-200/80 dark:divide-white/10">
                    {education.map((entry, idx) => (
                      <li
                        key={`${entry.title}-${idx}`}
                        className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-primary dark:text-white sm:text-sm">
                            {entry.title}
                          </p>
                          {entry.institution ? (
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                              {entry.institution}
                            </p>
                          ) : null}
                        </div>
                        {entry.year ? (
                          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-white/10 dark:text-slate-300">
                            {entry.year}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}

              {introEmbedUrl ? (
                <div className="rounded-2xl border border-slate-300/80 bg-white p-4 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                        Video Introduction
                      </p>
                      <h2 className="mt-0.5 font-display text-base font-extrabold text-primary dark:text-white sm:text-lg">
                        Meet {firstName}
                      </h2>
                    </div>
                    <PlayCircle className="h-5 w-5 shrink-0 text-accent" />
                  </div>

                  <div className="mt-3 aspect-video w-full overflow-hidden rounded-xl border border-slate-300/80 bg-black dark:border-white/10">
                    <iframe
                      src={introEmbedUrl}
                      title={`${name} introduction video`}
                      className="h-full w-full"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                </div>
              ) : null}

              {/* 6. Programs Taught (Compact clickable rows) */}
              {assignedPrograms.length > 0 ? (
                <div className="rounded-2xl border border-slate-300/80 bg-white p-4 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-extrabold text-primary dark:text-white sm:text-lg">
                      Programs Taught
                    </h2>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {assignedPrograms.length}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {assignedPrograms.map((program) => {
                      const programType = inferProgramType(program);
                      const baseHref =
                        programType === "tutoring"
                          ? "/academic-tutoring"
                          : "/courses";
                      const href = `${baseHref}?program=${encodeURIComponent(
                        program.id
                      )}`;
                      const catTitle =
                        programType === "tutoring"
                          ? "Academic Tutoring"
                          : categoryMap.get(program.category)?.title || "Course";

                      return (
                        <Link
                          key={program.id}
                          href={href}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-[#f8fafc] px-3.5 py-2.5 transition hover:border-primary/45 hover:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-accent/50"
                        >
                          <div className="min-w-0">
                            <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-accent-dark dark:text-accent">
                              <BookOpen className="h-3 w-3 shrink-0" />
                              <span className="truncate">{catTitle}</span>
                            </p>
                            <p className="mt-0.5 truncate text-xs font-extrabold text-primary group-hover:text-primary-light dark:text-white dark:group-hover:text-accent sm:text-sm">
                              {program.title}
                            </p>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary dark:group-hover:text-accent" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* 7. Verified Reviews (First 2 shown + Show all toggle to prevent mobile scroll bloat) */}
              {matchedReviews.length > 0 ? (
                <div
                  id="tutor-reviews"
                  className="scroll-mt-24 rounded-2xl border border-slate-300/80 bg-white p-4 shadow-sm dark:border-white/12 dark:bg-[#111115] dark:shadow-none sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-base font-extrabold text-primary dark:text-white sm:text-lg">
                        Verified Reviews
                      </h2>
                      {reviewStats.avgRating ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900 dark:border-accent/30 dark:bg-accent/10 dark:text-accent">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500 dark:fill-accent dark:text-accent" />
                          <span>{reviewStats.avgRating.toFixed(1)}</span>
                          <span className="font-semibold opacity-75">
                            ({reviewStats.count})
                          </span>
                        </span>
                      ) : null}
                    </div>

                    <Link
                      href="/reviews"
                      className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline dark:text-accent"
                    >
                      <span>All reviews</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>

                  <div className="mt-3.5 space-y-2.5">
                    {visibleReviews.map((review) => {
                      const stars = Math.max(
                        1,
                        Math.min(
                          5,
                          Math.round(review.teacherRating ?? review.rating ?? 5)
                        )
                      );
                      const subtitle = [review.authorRole, review.program]
                        .filter(Boolean)
                        .join(" · ");

                      return (
                        <Link
                          key={review.id}
                          href={`/reviews?review=${encodeURIComponent(review.id)}`}
                          className="group block rounded-xl border border-slate-200/90 bg-[#f8fafc] p-3.5 transition hover:border-primary/40 hover:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-accent/45"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className="flex items-center gap-0.5"
                              aria-label={`${stars} out of 5 stars`}
                            >
                              {Array.from({ length: 5 }).map((_, idx) => (
                                <Star
                                  key={idx}
                                  className={cn(
                                    "h-3 w-3",
                                    idx < stars
                                      ? "fill-amber-400 text-amber-400 dark:fill-accent dark:text-accent"
                                      : "text-slate-300 dark:text-slate-600"
                                  )}
                                />
                              ))}
                            </div>
                            {review.createdAt ? (
                              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                {new Date(review.createdAt).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    year: "numeric",
                                  }
                                )}
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                            &ldquo;{review.content}&rdquo;
                          </p>

                          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                            <p className="truncate">
                              <span className="font-bold text-primary dark:text-white">
                                {review.authorName}
                              </span>
                              {subtitle ? (
                                <span className="ml-1.5 text-slate-500 dark:text-slate-400">
                                  · {subtitle}
                                </span>
                              ) : null}
                            </p>
                            <ArrowRight className="h-3 w-3 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary dark:group-hover:text-accent" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  {matchedReviews.length > 2 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllReviews((prev) => !prev)}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300/90 bg-[#f4f7fb] py-2 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                    >
                      <span>
                        {showAllReviews
                          ? "Show fewer reviews"
                          : `Show all ${matchedReviews.length} reviews`}
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform",
                          showAllReviews ? "rotate-180" : ""
                        )}
                      />
                    </button>
                  ) : null}
                </div>
              ) : null}

              {/* Clean Exit Link (B2: No "Meet Other Tutors" bloat) */}
              <div className="pt-1">
                <Link
                  href="/tutors"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary transition hover:text-primary-light dark:text-slate-300 dark:hover:text-accent"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to All Tutors</span>
                </Link>
              </div>
            </div>

            {/* Desktop-Only Right Sticky Sidebar (Hidden on mobile so NOTHING is duplicated!) */}
            <aside className="hidden lg:sticky lg:top-28 lg:col-span-4 lg:block">
              <div className="rounded-2xl border border-slate-300/85 bg-white p-6 shadow-[0_14px_34px_-18px_rgba(0,40,85,0.2)] dark:border-white/15 dark:bg-[#111115] dark:shadow-none">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                  Free 1-on-1 Demo Class
                </p>
                <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-white">
                  Study with {firstName}
                </h2>

                <div className="mt-4">
                  <Link
                    href={requestHref}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
                  >
                    <span>Request This Tutor</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  {renderDirectContactButtons(false)}
                </div>

                {/* Desktop Credentials List (Shown ONCE on desktop) */}
                <dl className="mt-5 divide-y divide-slate-200/80 border-t border-slate-200/80 text-xs dark:divide-white/10 dark:border-white/10">
                  {credentialItems.map((item) => (
                    <div key={item.key} className="flex items-start gap-3 py-3">
                      <span className="mt-0.5 shrink-0">{item.icon}</span>
                      <div className="min-w-0 flex-1">
                        <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {item.label}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-primary dark:text-slate-100">
                          {item.value}
                        </dd>
                      </div>
                    </div>
                  ))}
                  {customHighlights.map((stat, idx) => (
                    <div
                      key={`d-stat-${stat.label}-${idx}`}
                      className="flex items-start justify-between gap-3 py-3"
                    >
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {stat.label}
                      </dt>
                      <dd className="text-right font-bold text-primary dark:text-white">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
