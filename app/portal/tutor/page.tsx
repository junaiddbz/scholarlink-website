import { Suspense } from "react";
import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { TutorUpdateForm } from "@/components/tutors/tutor-update-form";

export const metadata: Metadata = {
  title: "Tutor Portal",
  description: "Submit or update your Scholarlink tutor profile for admin review.",
};

export default function TutorPortalPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 dark:bg-black dark:text-slate-100">
      <Header />
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-28 sm:px-6 sm:pt-32">
        <Suspense
          fallback={
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#111115] dark:text-slate-400">
              Loading Scholarlink Tutor Portal...
            </div>
          }
        >
          <TutorUpdateForm />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
