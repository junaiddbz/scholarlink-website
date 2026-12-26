"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface GoogleSignInButtonProps {
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  label?: string;
  loadingLabel?: string;
  variant?: "primary" | "outline";
  className?: string;
}

function GoogleMark({ colored }: { colored: boolean }) {
  if (colored) {
    return (
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.45 1.14-4.08 1.14-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.25 14.26A7.2 7.2 0 0 1 4.87 12c0-.78.14-1.54.38-2.26v-3.1H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.36l4-3.1Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.25 6.64l4 3.1c.95-2.85 3.61-4.97 6.75-4.97Z"
        />
      </svg>
    );
  }

  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.92 2.29-1.97 3v2.49h3.18c1.86-1.71 2.94-4.24 2.94-7.24 0-.39-.04-.79-.12-1.17z"
      />
      <path
        fill="currentColor"
        d="M12.17 22c2.65 0 4.88-.88 6.51-2.38l-3.18-2.49c-.88.59-2.01.94-3.33.94-2.56 0-4.73-1.73-5.51-4.05H3.38v2.57C5 19.82 8.33 22 12.17 22z"
      />
      <path
        fill="currentColor"
        d="M6.66 14.02a5.88 5.88 0 0 1 0-4.04V7.41H3.38a9.83 9.83 0 0 0 0 9.18l3.28-2.57z"
      />
      <path
        fill="currentColor"
        d="M12.17 5.93c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.99 14.81 2 12.17 2 8.33 2 5 4.18 3.38 7.41l3.28 2.57c.78-2.32 2.95-4.05 5.51-4.05z"
      />
    </svg>
  );
}

export function GoogleSignInButton({
  onClick,
  loading = false,
  disabled = false,
  label = "Continue with Google",
  loadingLabel = "Signing in...",
  variant = "primary",
  className,
}: GoogleSignInButtonProps) {
  return (
    <button
      type="button"
      disabled={loading || disabled}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full px-7 py-3 text-sm font-bold shadow-sm transition disabled:opacity-60",
        variant === "outline"
          ? "border border-slate-300 bg-white text-slate-800 hover:border-primary/40 hover:bg-slate-50 dark:border-white/20 dark:bg-[#1a1a20] dark:text-white dark:hover:border-accent/60"
          : "bg-primary text-white hover:bg-primary-light dark:bg-accent dark:text-primary dark:hover:bg-accent-light",
        className
      )}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <GoogleMark colored={variant === "outline"} />
      )}
      <span>{loading ? loadingLabel : label}</span>
    </button>
  );
}
