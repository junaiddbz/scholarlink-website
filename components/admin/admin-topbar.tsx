"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/layout/theme-provider";
import { signOutAdmin } from "@/lib/admin-client";
import { PORTAL_ROUTES } from "@/lib/portal-routes";

interface AdminTopbarProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  showSignOut?: boolean;
}

export function AdminTopbar({
  title,
  subtitle,
  backHref,
  backLabel = "Back",
  showSignOut = false,
}: AdminTopbarProps) {
  const { theme, toggleTheme } = useTheme();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutAdmin();
    } finally {
      window.location.assign(PORTAL_ROUTES.adminLogin);
    }
  };

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-white/75 p-3 dark:border-white/15 dark:bg-[#16161b]">
      <div className="flex items-center gap-3">
        {backHref ? (
          <Link
            href={backHref}
            className="inline-flex items-center gap-1 rounded-lg border border-primary/20 px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white dark:border-white/20 dark:text-slate-100 dark:hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        ) : null}
        <div>
          {subtitle ? (
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">{subtitle}</p>
          ) : null}
          <h1 className="text-xl font-black text-primary dark:text-white sm:text-2xl">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/20 text-primary transition hover:bg-primary/5 dark:border-white/20 dark:text-accent dark:hover:bg-white/10"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        {showSignOut ? (
          <button
            type="button"
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-primary/20 px-4 py-2 text-xs font-bold text-primary transition hover:bg-primary hover:text-white disabled:opacity-60 dark:border-amber-100/20 dark:text-stone-100 dark:hover:bg-white/10"
            onClick={() => void handleSignOut()}
          >
            {signingOut ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
