"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { Check, ChevronDown, Search, Star, X } from "lucide-react";

export const STAR_LABELS: Record<number, string> = {
  1: "Needs Improvement",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
export const GOOGLE_REVIEW_URL =
  process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() || "";

export function abbreviateName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return fullName.trim();
  }
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function isGoogleUser(user: User | null): user is User {
  if (!user) {
    return false;
  }
  return user.providerData.some(
    (provider) => provider.providerId === "google.com"
  );
}

export function isYouTubeUrl(value: string) {
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    return (
      host === "youtu.be" ||
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    );
  } catch {
    return false;
  }
}

export async function compressImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 450 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "");
          resolve(
            new File([blob], `${baseName}.webp`, { type: "image/webp" })
          );
        },
        "image/webp",
        0.84
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export function StarPicker({
  label,
  required,
  value,
  onChange,
  error,
}: {
  label: string;
  required?: boolean;
  value: number;
  onChange: (next: 1 | 2 | 3 | 4 | 5) => void;
  error?: string;
}) {
  const [hovered, setHovered] = useState(0);
  const activeValue = hovered || value;

  return (
    <div className="rounded-xl border border-slate-300/85 bg-[#f4f7fb] p-4 dark:border-white/15 dark:bg-[#18181f]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-primary dark:text-slate-200">
          {label} {required ? "*" : ""}
        </span>
        <span className="text-xs font-bold text-amber-800 dark:text-accent">
          {activeValue > 0
            ? `${activeValue}/5 • ${STAR_LABELS[activeValue]}`
            : "Tap a star"}
        </span>
      </div>

      <div
        className="mt-2.5 flex items-center gap-1.5"
        role="radiogroup"
        aria-label={label}
        onMouseLeave={() => setHovered(0)}
      >
        {([1, 2, 3, 4, 5] as const).map((star) => {
          const filled = star <= activeValue;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} out of 5 stars`}
              onMouseEnter={() => setHovered(star)}
              onClick={() => onChange(star)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-transparent transition hover:scale-110 hover:bg-amber-100/80 focus:outline-none focus-visible:border-accent dark:hover:bg-white/10"
            >
              <Star
                className={`h-6 w-6 transition-colors ${
                  filled
                    ? "text-amber-500"
                    : "text-slate-400 dark:text-slate-600"
                }`}
                fill={filled ? "currentColor" : "none"}
              />
            </button>
          );
        })}
      </div>

      {error ? (
        <p className="mt-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface SearchableOption {
  value: string;
  label: string;
  subtitle?: string;
}

export function SearchableSelect({
  id,
  options,
  value,
  onChange,
  placeholder,
  emptyMessage = "No matching suggestions found.",
  hasError = false,
  compact = false,
  align = "left",
}: {
  id: string;
  options: SearchableOption[];
  value: string;
  onChange: (nextValue: string) => void;
  placeholder: string;
  emptyMessage?: string;
  hasError?: boolean;
  compact?: boolean;
  align?: "left" | "right";
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const [query, setQuery] = useState(selectedOption?.label ?? "");
  const [isOpen, setIsOpen] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  // Keep visible text synced when selection changes externally or options finish loading
  useEffect(() => {
    if (!isDirty) {
      setQuery(selectedOption?.label ?? "");
    }
  }, [isDirty, selectedOption?.label]);

  // Close dropdown on outside click and restore committed selection so invalid text never sticks
  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setIsDirty(false);
        setQuery(selectedOption?.label ?? "");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [selectedOption?.label]);

  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!isDirty || !normalized) {
      return options;
    }
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.subtitle ?? ""}`.toLowerCase();
      return hay.includes(normalized);
    });
  }, [isDirty, options, query]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [filteredOptions.length, query, isOpen]);

  const selectOption = (opt: SearchableOption) => {
    onChange(opt.value);
    setQuery(opt.label);
    setIsDirty(false);
    setIsOpen(false);
  };

  const clearSelection = () => {
    onChange("");
    setQuery("");
    if (compact) {
      setIsDirty(false);
      setIsOpen(false);
    } else {
      setIsDirty(true);
      setIsOpen(true);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setHighlightedIndex((prev) =>
        filteredOptions.length > 0 ? (prev + 1) % filteredOptions.length : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setHighlightedIndex((prev) =>
        filteredOptions.length > 0
          ? (prev - 1 + filteredOptions.length) % filteredOptions.length
          : 0
      );
    } else if (event.key === "Enter" && isOpen) {
      event.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target) {
        selectOption(target);
      }
    } else if (event.key === "Escape") {
      setIsOpen(false);
      setIsDirty(false);
      setQuery(selectedOption?.label ?? "");
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 ${
            compact ? "left-3 h-3.5 w-3.5" : "left-3.5 h-4 w-4"
          }`}
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          autoComplete="off"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setIsDirty(true);
            setIsOpen(true);
            if (value) {
              onChange("");
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={
            compact
              ? `h-[38px] w-full truncate rounded-xl border bg-white pl-8 pr-12 text-xs font-bold text-primary placeholder:font-semibold placeholder:text-slate-600 transition focus:border-primary focus:outline-none dark:bg-[#111115] dark:text-slate-100 dark:placeholder:text-slate-300 dark:focus:border-accent sm:h-[36px] sm:rounded-full ${
                  value
                    ? "border-primary/60 dark:border-accent/60"
                    : "border-slate-300/90 dark:border-white/15"
                }`
              : `form-field w-full pl-10 pr-14 ${
                  hasError
                    ? "border-red-500 ring-1 ring-red-500/35 dark:border-red-400"
                    : ""
                }`
          }
        />

        <div
          className={`absolute top-1/2 flex -translate-y-1/2 items-center ${
            compact ? "right-1.5 gap-0" : "right-2 gap-0.5"
          }`}
        >
          {query ? (
            <button
              type="button"
              onClick={clearSelection}
              aria-label="Clear selection"
              className={`flex items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200/70 hover:text-primary dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white ${
                compact ? "h-6 w-6" : "h-7 w-7"
              }`}
            >
              <X className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
            </button>
          ) : null}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Toggle suggestions"
            onClick={() => {
              setIsOpen((prev) => !prev);
              inputRef.current?.focus();
            }}
            className={`flex items-center justify-center rounded-full text-slate-500 transition hover:text-primary dark:text-slate-400 dark:hover:text-white ${
              compact ? "h-6 w-6" : "h-7 w-7"
            }`}
          >
            <ChevronDown
              className={`transition-transform ${
                compact ? "h-3.5 w-3.5" : "h-4 w-4"
              } ${isOpen ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {isOpen ? (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          className={`absolute z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-300 bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(0,40,85,0.28)] dark:border-white/15 dark:bg-[#141419] dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.85)] ${
            compact
              ? align === "right"
                ? "right-0 min-w-[230px] sm:left-0 sm:right-0 sm:min-w-full"
                : "left-0 min-w-[230px] sm:right-0 sm:min-w-full"
              : "left-0 right-0"
          }`}
        >
          {filteredOptions.length === 0 ? (
            <li className="px-3 py-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {emptyMessage}
            </li>
          ) : (
            filteredOptions.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;
              return (
                <li key={opt.value} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      selectOption(opt);
                    }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition ${
                      isSelected
                        ? "bg-primary/10 text-primary dark:bg-accent/15 dark:text-accent"
                        : isHighlighted
                          ? "bg-slate-100 text-primary dark:bg-white/10 dark:text-white"
                          : "text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold sm:text-[13px]">
                        {opt.label}
                      </p>
                      {opt.subtitle ? (
                        <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {opt.subtitle}
                        </p>
                      ) : null}
                    </div>
                    {isSelected ? (
                      <Check className="h-4 w-4 shrink-0 text-primary dark:text-accent" />
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}
