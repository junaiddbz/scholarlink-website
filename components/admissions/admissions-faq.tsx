import { ChevronDown } from "lucide-react";
import type { FaqItem } from "@/lib/seo";

export const ADMISSIONS_FAQS: FaqItem[] = [
  {
    question: "Do you offer a free demo class before enrollment?",
    answer:
      "Yes. After reviewing your application and learning goals, we schedule a free trial demo session so the student and parents can evaluate the tutor and teaching style before committing.",
  },
  {
    question: "Which international curricula and boards do you support?",
    answer:
      "Our tutors cover Cambridge O Levels, A Levels, IGCSE, IB, American Curriculum, Federal Board, and custom home-schooling plans, alongside IELTS, Quran, Computer, and Creative Media courses.",
  },
  {
    question: "Can classes be scheduled across UK, GCC, and Canada timezones?",
    answer:
      "Yes. We run flexible weekday and weekend batches tailored to PKT, GST, AST, GMT, EST, and PST so international families can choose convenient after-school or weekend slots.",
  },
  {
    question: "Are classes 1-on-1 or in small groups?",
    answer:
      "We offer both personalized 1-on-1 coaching and structured small-group sessions depending on the subject, student grade, and parent preference.",
  },
  {
    question: "How do parents track student progress?",
    answer:
      "Tutors share regular weekly progress updates, homework feedback, and mock test checkpoints directly with parents via WhatsApp or email.",
  },
];

export function AdmissionsFaq() {
  return (
    <section
      aria-labelledby="admissions-faq-heading"
      className="border-t border-slate-200/80 bg-slate-50 py-8 dark:border-white/10 dark:bg-[#09090b] sm:py-14 md:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-5 max-w-2xl sm:mb-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent sm:text-xs">
            Parent Questions
          </p>
          <h2 id="admissions-faq-heading" className="mt-1.5 text-xl font-extrabold tracking-tight text-primary dark:text-white sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 hidden text-sm leading-relaxed text-slate-600 dark:text-slate-300 md:block">
            Quick answers on free demo sessions, international schedules, and how onboarding works.
          </p>
        </div>

        <div className="space-y-2.5 sm:space-y-3">
          {ADMISSIONS_FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-xl border border-slate-200/90 bg-white p-3.5 transition hover:border-primary/25 dark:border-white/10 dark:bg-[#111115] dark:hover:border-accent/40 sm:rounded-2xl sm:p-5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-extrabold text-primary dark:text-white sm:text-base">
                <span>{faq.question}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-accent transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="mt-2.5 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600 dark:border-white/10 dark:text-slate-300 sm:mt-3 sm:pt-3 sm:text-sm">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
