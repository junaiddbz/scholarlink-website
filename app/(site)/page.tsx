export const revalidate = 60;

import fs from "node:fs";
import path from "node:path";
import { Hero } from "@/components/home/hero";
import { HomeAmbientShell } from "@/components/home/ambient-backdrop";
import { TrustRibbon } from "@/components/home/trust-ribbon";
import { AnnouncementRail } from "@/components/home/announcement-rail";
import { ProgramCatalog } from "@/components/home/program-catalog";
import { Tutors } from "@/components/tutors/tutors";
import { ReviewTeaser } from "@/components/home/review-teaser";
import { Admissions } from "@/components/home/admissions";
import {
  readAnnouncements,
  readCategories,
  readPrograms,
  readReviews,
  readTutors,
} from "@/lib/catalog-store";
import { PROGRAM_CATEGORIES, PROGRAMS } from "@/lib/programs";
import { REVIEWS, stripPrivateReviewFields } from "@/lib/reviews";
import { stripPrivateTutorFields, TUTOR_MEMBERS } from "@/lib/tutors";

function getHeroMedia(): { videos: string[]; initialPoster: string } {
  try {
    const heroDir = path.join(process.cwd(), "public", "assets", "hero");
    const files = fs
      .readdirSync(heroDir)
      .filter((name) => /^hero_bg\d*\.mp4$/i.test(name))
      .sort((a, b) => a.localeCompare(b));
    if (files.length === 0) {
      return {
        videos: ["/assets/hero/hero_bg.mp4"],
        initialPoster: "/assets/hero/hero_bg.webp",
      };
    }
    const videos = files.map((file) => `/assets/hero/${file}`);
    const firstPosterName = path.basename(videos[0]).replace(/\.mp4$/i, ".webp");
    const initialPoster = fs.existsSync(path.join(heroDir, firstPosterName))
      ? `/assets/hero/${firstPosterName}`
      : "/assets/hero/hero_bg.webp";
    return { videos, initialPoster };
  } catch {
    return {
      videos: ["/assets/hero/hero_bg.mp4"],
      initialPoster: "/assets/hero/hero_bg.webp",
    };
  }
}

export default async function Home() {
  const { videos: heroVideos, initialPoster } = getHeroMedia();

  const [announcements, categories, programs, tutors, reviews] = await Promise.all([
    readAnnouncements(false).catch(() => []),
    readCategories(false).catch(() => PROGRAM_CATEGORIES),
    readPrograms(false).catch(() => PROGRAMS),
    readTutors(false)
      .then((list) => list.map(stripPrivateTutorFields))
      .catch(() => TUTOR_MEMBERS),
    readReviews(false)
      .then((list) => list.map(stripPrivateReviewFields))
      .catch(() => REVIEWS.filter((r) => r.isPublished)),
  ]);

  return (
    <>
      <Hero videos={heroVideos} initialPoster={initialPoster} />
      <HomeAmbientShell>
        <TrustRibbon />
        <AnnouncementRail initialAnnouncements={announcements} />
        <ProgramCatalog
          initialCategories={categories.length ? categories : PROGRAM_CATEGORIES}
          initialPrograms={programs.length ? programs : PROGRAMS}
        />
        <Tutors initialTutors={tutors.length ? tutors : TUTOR_MEMBERS} />
        <ReviewTeaser
          initialReviews={
            reviews.length ? reviews : REVIEWS.filter((r) => r.isPublished)
          }
        />
      </HomeAmbientShell>
      <Admissions />
    </>
  );
}
