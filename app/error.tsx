"use client";

import { useEffect, type CSSProperties } from "react";
import Link from "next/link";
import { Home, RefreshCw } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("Scholarlink runtime error boundary caught:", error);
  }, [error]);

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
            Temporary Issue
          </p>

          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Something Went Wrong
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
            We hit a temporary snag loading this page. Try refreshing below, or
            return to the homepage.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-xs font-bold text-primary transition hover:bg-accent-light sm:w-auto sm:text-sm"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Try Again</span>
            </button>

            <Link
              href="/"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-xs font-semibold text-white transition hover:bg-white/20 sm:w-auto sm:text-sm"
            >
              <Home className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
