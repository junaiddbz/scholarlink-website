"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, m } from "framer-motion";
import { ChevronDown, RotateCcw, X } from "lucide-react";
import { acquireScrollLock } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";

interface AdminEditorDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  headerExtra?: ReactNode;
  restoredFromDraft?: boolean;
  onDiscardDraft?: () => void;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

export function AdminEditorDrawer({
  open,
  title,
  subtitle,
  headerExtra,
  restoredFromDraft = false,
  onDiscardDraft,
  onClose,
  footer,
  children,
}: AdminEditorDrawerProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    return acquireScrollLock();
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <m.div
          data-no-swipe="true"
          className="fixed inset-0 z-[65] flex items-end justify-end bg-black/60 backdrop-blur-sm lg:items-stretch"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <m.div
            className="flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-slate-300/90 bg-white shadow-2xl dark:border-white/15 dark:bg-[#0d0d10] lg:h-full lg:max-h-none lg:max-w-xl lg:rounded-none lg:border-l lg:border-t-0"
            initial={{ y: 32, opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 32, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="flex justify-center pt-2 lg:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>

            {/* Sticky Drawer Header */}
            <div className="flex shrink-0 items-start justify-between gap-2.5 border-b border-slate-200/90 px-4 py-3 dark:border-white/10 sm:px-5 sm:py-4">
              <div className="min-w-0 flex-1">
                {subtitle ? (
                  <p className="truncate text-[10px] font-bold uppercase tracking-[0.15em] text-accent-dark dark:text-accent">
                    {subtitle}
                  </p>
                ) : null}
                <h2 className="truncate font-display text-base font-extrabold text-primary dark:text-white sm:text-lg">
                  {title}
                </h2>
                {restoredFromDraft ? (
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                      Draft restored
                    </span>
                    {onDiscardDraft ? (
                      <button
                        type="button"
                        onClick={onDiscardDraft}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Discard</span>
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {headerExtra}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close editor"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-slate-50 text-slate-600 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Form Body */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-5 sm:py-4">
              {children}
            </div>

            {/* Sticky Action Footer */}
            {footer ? (
              <div className="shrink-0 border-t border-slate-200/90 bg-slate-50/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-white/10 dark:bg-[#09090b]/95 sm:px-5 sm:py-3.5">
                {footer}
              </div>
            ) : null}
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}

interface AdminDrawerSectionProps {
  title: string;
  description?: string;
  badge?: string | null;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
  children: ReactNode;
  className?: string;
}

/**
 * Collapsible mobile-friendly accordion section used inside AdminEditorDrawer
 * to keep optional fields tidy without overwhelming small viewports.
 */
export function AdminDrawerSection({
  title,
  description,
  badge,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
  className,
}: AdminDrawerSectionProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-slate-200/90 bg-[#f6f9fc] dark:border-white/10 dark:bg-[#131318]",
        className
      )}
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-2.5 px-3.5 py-3 text-left transition hover:bg-slate-100/70 dark:hover:bg-white/[0.03] sm:px-4"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-primary dark:text-white">
              {title}
            </span>
            {badge ? (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary dark:bg-accent/15 dark:text-accent">
                {badge}
              </span>
            ) : null}
          </div>
          {description ? (
            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {description}
            </p>
          ) : null}
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
            isOpen ? "rotate-180 text-primary dark:text-accent" : ""
          )}
        />
      </button>

      {isOpen ? (
        <div className="space-y-3 border-t border-slate-200/80 bg-white p-3.5 dark:border-white/10 dark:bg-[#0d0d10] sm:p-4">
          {children}
        </div>
      ) : null}
    </div>
  );
}
