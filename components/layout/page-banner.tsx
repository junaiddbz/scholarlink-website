import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

interface PageBannerProps {
  breadcrumbLabel: string;
  eyebrow: string;
  title: ReactNode;
  description: string;
  children?: ReactNode;
}

export function PageBanner({
  breadcrumbLabel,
  eyebrow,
  title,
  description,
  children,
}: PageBannerProps) {
  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-[#001d3d] text-white dark:border-amber-100/10 dark:bg-[#0e0c09]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_18%,rgba(234,170,0,0.12),transparent_44%),radial-gradient(circle_at_12%_85%,rgba(56,189,248,0.1),transparent_40%)] dark:bg-[radial-gradient(ellipse_at_50%_45%,rgba(255,224,148,0.055),rgba(234,178,64,0.022)_46%,transparent_72%)]"
        aria-hidden="true"
      />

      <div
        style={
          {
            "--safe-top": "max(0.625rem, env(safe-area-inset-top))",
          } as CSSProperties
        }
        className="relative z-10 mx-auto max-w-7xl px-4 pb-8 pt-[calc(5rem+var(--safe-top))] sm:px-6 sm:pb-12 sm:pt-32 lg:px-8 lg:pb-16"
      >
        <nav aria-label="Breadcrumb" className="mb-4 text-xs font-medium text-slate-300/90 sm:mb-6">
          <ol className="flex items-center">
            <li>
              <Link href="/" className="transition-colors hover:text-accent">
                Home
              </Link>
            </li>
            <li aria-hidden="true" className="mx-2 text-slate-500">
              /
            </li>
            <li aria-current="page" className="font-semibold text-white">
              {breadcrumbLabel}
            </li>
          </ol>
        </nav>

        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent sm:text-xs">
          {eyebrow}
        </p>
        <h1 className="mt-2 max-w-3xl font-display text-2xl font-extrabold leading-[1.12] tracking-tight text-white dark:text-[#f7f4ee] sm:mt-2.5 sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        <p className="mt-2.5 max-w-2xl text-xs font-normal leading-relaxed text-slate-200/90 dark:text-stone-300 sm:mt-4 sm:text-base">
          {description}
        </p>

        {children ? <div className="mt-4 sm:mt-6">{children}</div> : null}
      </div>
    </section>
  );
}
