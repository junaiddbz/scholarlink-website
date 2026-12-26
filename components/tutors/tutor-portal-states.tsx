"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogOut,
  MessageCircle,
  ShieldCheck,
  UserX,
} from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { PORTAL_ROUTES } from "@/lib/portal-routes";

export function TutorPortalLoadingCard({
  loadingProfile,
}: {
  loadingProfile: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm dark:border-white/10 dark:bg-[#111115]">
      <Loader2 className="h-6 w-6 animate-spin text-accent" />
      <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
        {loadingProfile
          ? "Loading your Scholarlink tutor profile..."
          : "Checking sign-in status..."}
      </p>
    </div>
  );
}

export function TutorPortalSignInGate({
  signingIn,
  isFirebaseConfigured,
  authError,
  onSignIn,
}: {
  signingIn: boolean;
  isFirebaseConfigured: boolean;
  authError: string | null;
  onSignIn: () => void;
}) {
  return (
    <div className="rounded-3xl border border-slate-200/90 bg-white p-7 text-center shadow-sm dark:border-white/10 dark:bg-[#111115] sm:p-10">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href={PORTAL_ROUTES.hub}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-primary/40 hover:text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:border-accent/50 dark:hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Portals</span>
        </Link>
      </div>

      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary dark:bg-accent/15 dark:text-accent">
        <ShieldCheck className="h-7 w-7" />
      </div>
      <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark dark:text-accent">
        Scholarlink Tutor Portal
      </p>
      <h1 className="mt-1.5 font-display text-2xl font-extrabold text-primary dark:text-white sm:text-3xl">
        Sign In to Update Your Profile
      </h1>
      <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        Sign in with the Google email registered by Scholarlink Admin to update
        your photo, bio, qualifications, subjects, and availability.
      </p>

      {authError ? (
        <div className="mx-auto mt-4 flex max-w-md items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-left text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{authError}</span>
        </div>
      ) : null}

      <div className="mt-6 flex flex-col items-center gap-3">
        <GoogleSignInButton
          loading={signingIn}
          disabled={!isFirebaseConfigured}
          onClick={onSignIn}
        />

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Not a Scholarlink tutor yet?{" "}
          <Link
            href="/become-a-tutor"
            className="font-bold text-primary underline decoration-accent underline-offset-2 dark:text-accent"
          >
            Apply to teach with us
          </Link>
        </p>
      </div>
    </div>
  );
}

export function TutorPortalUnregisteredCard({
  email,
  onSwitchAccount,
  onSignOut,
}: {
  email: string;
  onSwitchAccount: () => void;
  onSignOut: () => void;
}) {
  const whatsappAdminText = encodeURIComponent(
    `Assalam o Alaikum Scholarlink Admin! Please link my Google email (${email}) to my Scholarlink tutor profile so I can update my details on the Tutor Portal.`
  );

  return (
    <div className="rounded-3xl border border-amber-200 bg-white p-7 text-center shadow-sm dark:border-amber-500/30 dark:bg-[#111115] sm:p-10">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href={PORTAL_ROUTES.hub}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-primary/40 hover:text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:border-accent/50 dark:hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Portals</span>
        </Link>
      </div>

      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
        <UserX className="h-7 w-7" />
      </div>
      <h1 className="mt-4 font-display text-xl font-extrabold text-primary dark:text-white sm:text-2xl">
        Google Account Not Linked Yet
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        You&apos;re signed in as{" "}
        <span className="font-bold text-primary dark:text-white">{email}</span>,
        which is not registered on an active Scholarlink tutor profile yet.
      </p>
      <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
        If you already teach with Scholarlink, switch to your registered Gmail
        or message Admin to link this email.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onSwitchAccount}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-bold text-white transition hover:bg-primary-light dark:bg-accent dark:text-primary"
        >
          <span>Switch Google Account</span>
        </button>
        <a
          href={`https://wa.me/923310207775?text=${whatsappAdminText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-emerald-600 px-5 text-xs font-bold text-white transition hover:bg-emerald-700"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>Ask Admin to Link Email</span>
        </a>
        <Link
          href="/become-a-tutor"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-5 text-xs font-bold text-primary transition hover:border-primary/50 dark:border-accent/40 dark:bg-accent/10 dark:text-accent"
        >
          <span>Apply to Become a Tutor</span>
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-slate-200 px-4 text-xs font-bold text-slate-600 dark:border-white/15 dark:text-slate-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}

export function TutorPortalErrorCard({
  message,
  onRetry,
  onSignOut,
}: {
  message: string;
  onRetry: () => void;
  onSignOut: () => void;
}) {
  return (
    <div className="rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm dark:border-red-500/30 dark:bg-[#111115]">
      <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
      <p className="mt-3 text-sm font-bold text-primary dark:text-white">
        {message}
      </p>
      <div className="mt-5 flex justify-center gap-2.5">
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-white dark:bg-accent dark:text-primary"
        >
          Try Again
        </button>
        <button
          type="button"
          onClick={onSignOut}
          className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 dark:border-white/15 dark:text-slate-300"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}

export function TutorPortalSuccessCard({
  autoApproved,
  name,
  onBackToProfile,
}: {
  autoApproved: boolean;
  name: string;
  onBackToProfile: () => void;
}) {
  return (
    <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm dark:border-emerald-500/30 dark:bg-[#111115]">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
        <CheckCircle2 className="h-7 w-7" />
      </div>
      <h1 className="mt-4 font-display text-2xl font-extrabold text-primary dark:text-white">
        {autoApproved
          ? "Profile Updated Live!"
          : "Profile Update Sent for Review!"}
      </h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {autoApproved
          ? `Thank you, ${name}. Your updated details are now live on the Scholarlink website.`
          : `Thank you, ${name}. Your changes are in the Scholarlink Admin approval queue and will go live as soon as reviewed.`}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onBackToProfile}
          className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-primary transition hover:border-primary/40 dark:border-white/15 dark:bg-white/5 dark:text-white"
        >
          Back to My Profile
        </button>
        <Link
          href="/tutors"
          className="inline-flex items-center justify-center rounded-full bg-accent px-6 py-2.5 text-xs font-extrabold text-primary transition hover:bg-accent-light"
        >
          View Tutors Page
        </Link>
      </div>
    </div>
  );
}
