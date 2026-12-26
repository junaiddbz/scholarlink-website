import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner } from "@/components/layout/page-banner";
import { JsonLd } from "@/components/layout/json-ld";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "How Scholarlink Online Tutors collects, protects, and uses parent and student information across tutoring inquiries and Google-verified reviews.",
  path: "/privacy",
});

const POLICY_SECTIONS = [
  {
    title: "1. Information We Collect",
    body: "When you request a tutor or submit a review on Scholarlink Online Tutors, we only collect information you voluntarily provide: student grade/curriculum and guardian contact details (for scheduling demo classes), or your Google account name, email address, rating, written feedback, and optional photo/video attachment when submitting a verified review.",
  },
  {
    title: "2. How We Use Google Sign-In Data",
    body: "We use Google Sign-In strictly to verify that submitted course and tutor reviews come from real parents and students and to prevent automated spam. During review submission, you choose whether your verified email is shown publicly alongside your review or kept strictly private for admin verification only. You may also shorten your public display name (for example, using initials) before submitting.",
  },
  {
    title: "3. Review Moderation & Attached Media",
    body: "All parent and student reviews remain unpublished until reviewed by our academic team. Optional photos or short videos attached to reviews are stored securely via Cloudinary and are permanently deleted if a submission is rejected or removed at your request.",
  },
  {
    title: "4. Data Sharing & Security",
    body: "We never sell, rent, or trade parent or student contact details to third parties or advertisers. Information is accessed only by authorized Scholarlink academic coordinators to match tutors, arrange classes, and verify authentic feedback.",
  },
  {
    title: "5. Requesting Updates or Deletion",
    body: "You may request an edit or permanent deletion of your published review, attached photo/video, or inquiry details at any time by emailing scholarlinkonlinetutors@gmail.com or messaging our coordinator on WhatsApp.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy" },
        ])}
      />

      <PageBanner
        breadcrumbLabel="Privacy Policy"
        eyebrow="Trust & Family Privacy"
        title="Privacy Policy"
        description="Scholarlink Online Tutors respects the privacy of every student and parent. Here is how we handle your tutoring inquiries and verified reviews."
      />

      <section className="bg-white py-8 dark:bg-black sm:py-14 md:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-4 sm:space-y-5">
            {POLICY_SECTIONS.map((section) => (
              <article
                key={section.title}
                className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-5 dark:border-white/10 dark:bg-[#111115] sm:rounded-2xl sm:p-6"
              >
                <h2 className="font-display text-base font-extrabold text-primary dark:text-white sm:text-lg">
                  {section.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                  {section.body}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
            <p>Last updated: {new Date().getFullYear()} • Scholarlink Online Tutors</p>
            <Link
              href="/"
              className="font-bold text-primary transition hover:underline dark:text-accent"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
