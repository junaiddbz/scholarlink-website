"use client";

import { useMemo } from "react";
import { m, useReducedMotion } from "framer-motion";
import { ArrowRight, GraduationCap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  getTutorDegree,
  getTutorHref,
  getTutorImage,
  getTutorName,
  getTutorRole,
  selectHomepageTutors,
  type TutorMember,
} from "@/lib/tutors";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { useTutorsData } from "@/hooks/use-tutors-data";

interface TutorsProps {
  initialTutors?: TutorMember[];
}

function AcademyHeadCard({
  tutor,
  profileHref,
}: {
  tutor: TutorMember;
  profileHref: string;
}) {
  const name = getTutorName(tutor);
  const role = getTutorRole(tutor);
  const degree = getTutorDegree(tutor);
  const image = getTutorImage(tutor);

  return (
    <Link
      href={profileHref}
      aria-label={`View profile for ${name}`}
      className="group relative flex h-full flex-col items-center p-5 text-center transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:p-6"
    >
      {/* Centered Editorial Portrait */}
      <div className="relative mt-1 h-[74px] w-[74px] shrink-0 overflow-hidden rounded-full ring-2 ring-accent/45 ring-offset-2 ring-offset-white transition duration-200 group-hover:ring-accent dark:ring-amber-300/50 dark:ring-offset-[#161410] sm:h-20 sm:w-20">
        <Image
          src={image}
          alt={name}
          fill
          sizes="80px"
          className="object-cover"
        />
      </div>

      {/* Leadership Identity */}
      <div className="mt-4 w-full min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-accent-dark dark:text-accent">
          {role}
        </p>
        <h3 className="mt-1 truncate font-display text-base font-extrabold tracking-tight text-primary transition-colors group-hover:text-primary-light dark:text-[#f7f4ee] dark:group-hover:text-accent sm:text-lg">
          {name}
        </h3>
        <p className="mt-1.5 inline-flex max-w-full items-center justify-center gap-1.5 text-xs font-medium text-slate-600 dark:text-stone-300">
          <GraduationCap className="h-3.5 w-3.5 shrink-0 text-primary/75 dark:text-accent" />
          <span className="truncate">{degree}</span>
        </p>
      </div>

      {/* Minimal Editorial Footer */}
      <div className="mt-auto w-full pt-5">
        <div className="flex items-center justify-center gap-1.5 border-t border-slate-200/80 pt-3.5 text-xs font-bold text-primary/85 transition-colors group-hover:text-primary dark:border-amber-100/10 dark:text-stone-300 dark:group-hover:text-accent">
          <span>View Profile</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
        </div>
      </div>
    </Link>
  );
}

export function Tutors({ initialTutors }: TutorsProps = {}) {
  const shouldReduceMotion = useReducedMotion();
  const { tutors } = useTutorsData(initialTutors);

  // Strictly show only the top 3 ranked Academy Heads on the Homepage
  const featuredTutors = useMemo(
    () => selectHomepageTutors(tutors, 3),
    [tutors]
  );

  return (
    <section
      id="tutors"
      className="scroll-mt-20 border-y border-slate-300/45 bg-white/50 py-10 dark:border-amber-100/10 dark:bg-transparent sm:py-14 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <m.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 flex items-end justify-between gap-4 sm:mb-8 lg:mb-12"
        >
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
              Academy Leadership
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-primary dark:text-[#f7f4ee] sm:text-3xl lg:text-4xl">
              Meet Our Academy Heads
            </h2>
            <p className="mt-2 hidden text-sm leading-relaxed text-slate-600 dark:text-stone-300 md:block md:text-base">
              Senior educators leading our curriculum standards, tutor quality, and
              student outcomes.
            </p>
          </div>

          <Link
            href="/tutors"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-300/90 bg-white/95 px-3.5 py-1.5 text-[11px] font-bold text-primary shadow-sm transition-colors hover:border-primary hover:bg-primary hover:text-white dark:border-amber-100/15 dark:bg-[#161410]/90 dark:text-stone-200 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-primary md:px-5 md:py-2.5 md:text-xs md:shadow-none"
          >
            <span>View All Tutors</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </m.div>

        {/* Distinct 3-Column Editorial Leadership Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          {featuredTutors.map((tutor, idx) => (
            <m.div
              key={tutor.id || tutor.name}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.45,
                delay: idx * 0.07,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="h-full"
            >
              <SpotlightCard className="h-full rounded-3xl border border-amber-400/55 bg-white/95 shadow-[0_14px_34px_-22px_rgba(179,130,0,0.22)] transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-accent/85 hover:bg-white hover:shadow-[0_18px_38px_-20px_rgba(179,130,0,0.3)] dark:border-amber-300/35 dark:bg-[#161410]/85 dark:shadow-[inset_0_1px_0_rgba(255,236,195,0.12)] dark:hover:border-amber-300/70 dark:hover:bg-[#1d1a14]/95">
                <AcademyHeadCard
                  tutor={tutor}
                  profileHref={getTutorHref(tutor, tutors)}
                />
              </SpotlightCard>
            </m.div>
          ))}
        </div>
      </div>
    </section>
  );
}
