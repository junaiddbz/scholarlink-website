"use client";

import { useMemo, useState } from "react";
import { ArrowRight, RotateCcw, Search, X } from "lucide-react";
import Link from "next/link";
import type { Program } from "@/lib/programs";
import type { ReviewItem } from "@/lib/reviews";
import { getTutorReviewStats } from "@/lib/tutor-reviews";
import {
  getTutorDegree,
  getTutorExpertise,
  getTutorHref,
  getTutorLanguages,
  getTutorName,
  getTutorRole,
  type TutorMember,
} from "@/lib/tutors";
import { TutorCard } from "@/components/tutors/tutor-card";
import { PageBanner } from "@/components/layout/page-banner";
import { useCatalogData } from "@/hooks/use-catalog-data";
import { useReviewsData } from "@/hooks/use-reviews-data";
import { useTutorsData } from "@/hooks/use-tutors-data";

interface TutorsViewProps {
  initialTutors?: TutorMember[];
  initialPrograms?: Program[];
  initialReviews?: ReviewItem[];
}

export function TutorsView({
  initialTutors,
  initialPrograms,
  initialReviews,
}: TutorsViewProps = {}) {
  const [searchQuery, setSearchQuery] = useState("");

  const {
    tutors: allTutors,
    leadTutors,
    subjectTutors,
    loading,
  } = useTutorsData(initialTutors);
  const { programs } = useCatalogData({
    programs: initialPrograms,
  });
  const { reviews } = useReviewsData(initialReviews);

  const reviewStatsByTutor = useMemo(
    () =>
      new Map(
        allTutors.map((tutor) => [
          tutor.id,
          getTutorReviewStats(tutor, reviews),
        ])
      ),
    [allTutors, reviews]
  );

  // Map tutor IDs -> assigned program titles so searching a course name finds its teachers too
  const assignedProgramTitlesByTutor = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const program of programs) {
      if (program.isArchived || program.isDraft || !program.tutorIds?.length) {
        continue;
      }
      for (const tutorId of program.tutorIds) {
        const list = map.get(tutorId) ?? [];
        list.push(program.title);
        map.set(tutorId, list);
      }
    }
    return map;
  }, [programs]);

  const isSearching = searchQuery.trim().length > 0;

  const filteredTutors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allTutors;

    return allTutors.filter((tutor) => {
      const assignedTitles = (
        assignedProgramTitlesByTutor.get(tutor.id) ?? []
      ).join(" ");
      const haystack = [
        getTutorName(tutor),
        getTutorRole(tutor),
        getTutorDegree(tutor),
        tutor.bio ?? "",
        getTutorExpertise(tutor).join(" "),
        (tutor.curricula ?? []).join(" "),
        (tutor.teachingHighlights ?? []).join(" "),
        getTutorLanguages(tutor),
        assignedTitles,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [allTutors, assignedProgramTitlesByTutor, searchQuery]);

  return (
    <>
      <PageBanner
        breadcrumbLabel="Tutors"
        eyebrow="Vetted Online Mentors"
        title="Meet Our Tutors"
        description="Learn one-on-one with vetted mentors focused on steady progress, exam readiness, and clear parent communication."
      >
        <div className="w-full max-w-xl space-y-2.5">
          {/* Sleek Dark-Glass Search Input */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by name, subject, board, or language..."
              aria-label="Search tutors"
              className="h-11 w-full rounded-full border border-white/20 bg-white/10 pl-11 pr-10 text-sm text-white placeholder:text-slate-300/75 backdrop-blur-md transition focus:border-accent/80 focus:bg-white/15 focus:outline-none sm:h-12"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-slate-200 transition hover:bg-white/25 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <p className="text-xs font-semibold tracking-wide text-slate-300">
            <span className="text-accent">{allTutors.length}</span>{" "}
            {allTutors.length === 1 ? "Tutor" : "Tutors"}
          </p>
        </div>
      </PageBanner>

      {/* Main Tutors Directory */}
      {isSearching ? (
        <section className="bg-[#e9eff6] py-7 dark:bg-black sm:py-12 md:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-4 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>
                Showing{" "}
                <strong className="font-bold text-primary dark:text-white">
                  {filteredTutors.length}
                </strong>{" "}
                {filteredTutors.length === 1 ? "tutor" : "tutors"}
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-accent"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Clear search</span>
              </button>
            </div>

            {filteredTutors.length === 0 ? (
              <div className="rounded-2xl border border-slate-300/85 bg-white px-6 py-10 text-center shadow-sm dark:border-white/15 dark:bg-[#111115] sm:rounded-3xl sm:py-12">
                <p className="font-display text-lg font-extrabold text-primary dark:text-white">
                  No tutors matched &ldquo;{searchQuery.trim()}&rdquo;
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                  Try another subject or name, or submit a tutor request and our
                  academic team will match a specialist for you.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-slate-300 bg-white px-5 text-xs font-bold text-primary transition hover:border-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Show All Tutors</span>
                  </button>
                  <Link
                    href="/request-tutor?source=tutors-empty-search"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-extrabold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light"
                  >
                    <span>Request a Custom Tutor Match</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
                {filteredTutors.map((tutor) => (
                  <TutorCard
                    key={tutor.id || tutor.name}
                    tutor={tutor}
                    showGroupBadge
                    profileHref={getTutorHref(tutor, allTutors)}
                    reviewStats={reviewStatsByTutor.get(tutor.id)}
                    programCount={
                      assignedProgramTitlesByTutor.get(tutor.id)?.length ?? 0
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* Lead Tutors Band */}
          <section className="bg-[#e9eff6] py-7 dark:bg-[#0b0a08] sm:py-12 md:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-4 max-w-2xl sm:mb-8">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
                  Academic Leadership
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-primary dark:text-white sm:text-3xl">
                  Lead Tutors
                </h2>
              </div>

              {loading && leadTutors.length === 0 ? (
                <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                  Loading tutors...
                </p>
              ) : null}

              <div
                className={`grid grid-cols-1 gap-3.5 md:gap-5 ${
                  leadTutors.length === 2 || leadTutors.length === 4
                    ? "sm:grid-cols-2"
                    : "sm:grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {leadTutors.map((tutor) => (
                  <TutorCard
                    key={tutor.id || tutor.name}
                    tutor={tutor}
                    profileHref={getTutorHref(tutor, allTutors)}
                    reviewStats={reviewStatsByTutor.get(tutor.id)}
                    programCount={
                      assignedProgramTitlesByTutor.get(tutor.id)?.length ?? 0
                    }
                  />
                ))}
              </div>
            </div>
          </section>

          {/* Subject Tutors Band */}
          <section className="border-t border-slate-200/90 bg-white py-7 dark:border-amber-100/10 dark:bg-[#110f0c] sm:py-12 md:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-4 max-w-2xl sm:mb-8">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
                  Subject Specialists
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-primary dark:text-white sm:text-3xl">
                  Subject Tutors
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
                {subjectTutors.map((tutor) => (
                  <TutorCard
                    key={tutor.id || tutor.name}
                    tutor={tutor}
                    surface="tinted"
                    profileHref={getTutorHref(tutor, allTutors)}
                    reviewStats={reviewStatsByTutor.get(tutor.id)}
                    programCount={
                      assignedProgramTitlesByTutor.get(tutor.id)?.length ?? 0
                    }
                  />
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Tutor Recruitment & Portal Band */}
      <section className="border-t border-slate-200/80 bg-[#f4f7fb] py-8 dark:border-amber-100/10 dark:bg-[#0b0a08] sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-300/85 bg-white p-5 shadow-sm dark:border-amber-100/15 dark:bg-[#161410] dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.06)] sm:rounded-3xl sm:p-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
                Teach With Scholarlink
              </p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-primary dark:text-white sm:text-2xl">
                Passionate Educator? Join Our Tutors
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                Mentor motivated students across the GCC, UK, Canada, and
                worldwide with flexible remote timings.
              </p>
            </div>
            <div className="flex shrink-0 items-center">
              <Link
                href="/become-a-tutor"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-primary px-6 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light sm:w-auto"
              >
                <span>Become a Tutor</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
