"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { adminFetch } from "@/lib/admin-client";
import { readAdminCache, writeAdminCache } from "@/lib/admin-persistence";

export interface AdminRecentRequest {
  id: string;
  referenceCode: string;
  studentName: string;
  programSummary: string;
  status: "new" | "contacted" | "scheduled" | "enrolled" | "archived";
  guardianPhone: string;
  submittedAt: string;
}

export interface AdminSummaryCounts {
  pendingReviews: number;
  publishedReviews: number;
  averageRating?: number | null;
  pendingTutorSubmissions: number;
  newTutorApplications: number;
  newTutorRequests: number;
  scheduledTutorRequests?: number;
  enrolledTutorRequests?: number;
  totalTutorRequests: number;
  activeCourses: number;
  activeTutoringPrograms?: number;
  activeCoursePrograms?: number;
  totalCourses: number;
  activeTutors: number;
  totalTutors: number;
  activeCategories: number;
  liveAnnouncements: number;
  totalAnnouncements: number;
  recentRequests?: AdminRecentRequest[];
  syncedAt?: string;
  loaded: boolean;
}

const DEFAULT_SUMMARY: AdminSummaryCounts = {
  pendingReviews: 0,
  publishedReviews: 0,
  averageRating: null,
  pendingTutorSubmissions: 0,
  newTutorApplications: 0,
  newTutorRequests: 0,
  scheduledTutorRequests: 0,
  enrolledTutorRequests: 0,
  totalTutorRequests: 0,
  activeCourses: 0,
  activeTutoringPrograms: 0,
  activeCoursePrograms: 0,
  totalCourses: 0,
  activeTutors: 0,
  totalTutors: 0,
  activeCategories: 0,
  liveAnnouncements: 0,
  totalAnnouncements: 0,
  recentRequests: [],
  loaded: false,
};

const SUMMARY_FRESH_WINDOW_MS = 30_000;

type ToastItem = {
  id: number;
  type: "success" | "error";
  message: string;
};

interface AdminContextValue {
  summary: AdminSummaryCounts;
  refreshSummary: (force?: boolean) => Promise<void>;
  notifySuccess: (message: string) => void;
  notifyError: (message: string) => void;
}

const AdminContext = createContext<AdminContextValue>({
  summary: DEFAULT_SUMMARY,
  refreshSummary: async () => {},
  notifySuccess: () => {},
  notifyError: () => {},
});

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [summary, setSummary] = useState<AdminSummaryCounts>(DEFAULT_SUMMARY);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const lastFetchedAtRef = useRef<number>(0);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const pushToast = useCallback((type: "success" | "error", message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const notifySuccess = useCallback(
    (message: string) => pushToast("success", message),
    [pushToast]
  );

  const notifyError = useCallback(
    (message: string) => pushToast("error", message),
    [pushToast]
  );

  const refreshSummary = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && lastFetchedAtRef.current > 0 && now - lastFetchedAtRef.current < SUMMARY_FRESH_WINDOW_MS) {
      return;
    }

    if (inFlightRef.current) {
      return inFlightRef.current;
    }

    const request = (async () => {
      try {
        const res = await adminFetch<{ data?: AdminSummaryCounts }>(
          "/api/admin/summary",
          { cache: "no-store" }
        );
        if (res.data) {
          lastFetchedAtRef.current = Date.now();
          setSummary(res.data);
          writeAdminCache("summary_counts", res.data);
        }
      } catch {
        // Silently keep cached summary if unauthenticated (e.g. on /admin/login)
      } finally {
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = request;
    return request;
  }, []);

  useEffect(() => {
    const cached = readAdminCache<AdminSummaryCounts>("summary_counts", 180_000);
    if (cached) {
      setSummary(cached);
    }
  }, []);

  const value = useMemo(
    () => ({ summary, refreshSummary, notifySuccess, notifyError }),
    [notifyError, notifySuccess, refreshSummary, summary]
  );

  return (
    <AdminContext.Provider value={value}>
      {children}

      {/* Floating Mobile & Desktop Toast Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[90] flex flex-col items-center gap-2 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:items-end"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl backdrop-blur-xl ${
              toast.type === "success"
                ? "border-emerald-300/80 bg-emerald-950/95 text-emerald-100 dark:border-emerald-500/40"
                : "border-red-300/80 bg-red-950/95 text-red-100 dark:border-red-500/40"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              aria-label="Dismiss notification"
              className="rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </AdminContext.Provider>
  );
}

export function useAdminContext() {
  return useContext(AdminContext);
}
