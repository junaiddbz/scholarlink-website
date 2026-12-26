import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Home } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main
        style={
          {
            "--safe-top": "max(0.625rem, env(safe-area-inset-top))",
          } as CSSProperties
        }
        className="relative flex min-h-[78vh] flex-col items-center justify-center overflow-hidden bg-[#001d3d] px-4 pb-16 pt-[calc(5.75rem+var(--safe-top))] text-center text-white dark:bg-[#050507] sm:px-6 sm:pt-36"
      >
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_20%,rgba(234,170,0,0.14),transparent_42%),radial-gradient(circle_at_18%_82%,rgba(56,189,248,0.1),transparent_40%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
            Error 404
          </p>

          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Page Not Found
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
            The page you are looking for may have moved or no longer exists. Explore our Academic
            Tutoring or Courses to get back on track.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-xs font-bold text-primary transition hover:bg-accent-light sm:w-auto sm:text-sm"
            >
              <Home className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>

            <Link
              href="/academic-tutoring"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-xs font-semibold text-white transition hover:bg-white/20 sm:w-auto sm:text-sm"
            >
              <BookOpen className="h-4 w-4" />
              <span>Academic Tutoring</span>
            </Link>

            <Link
              href="/courses"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-xs font-semibold text-slate-200 transition hover:border-accent/60 hover:text-accent sm:w-auto sm:text-sm"
            >
              <span>Browse Courses</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
