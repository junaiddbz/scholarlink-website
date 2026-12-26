"use client";

import { useEffect, useMemo, useState } from "react";
import {
  sortAnnouncements,
  type AnnouncementItem,
} from "@/lib/announcements";
import {
  fetchWithPublicCache,
  getPublicCache,
  peekPublicCache,
  setPublicCache,
} from "@/hooks/public-data-cache";

interface ApiResponse<T> {
  data: T;
}

const ANNOUNCEMENTS_CACHE_KEY = "public:announcements";

export function useAnnouncementsData(initialAnnouncements?: AnnouncementItem[]) {
  const hasServerInitial = Array.isArray(initialAnnouncements);

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(() => {
    if (hasServerInitial && initialAnnouncements) {
      return sortAnnouncements(initialAnnouncements);
    }
    const cached = peekPublicCache<AnnouncementItem[]>(ANNOUNCEMENTS_CACHE_KEY);
    if (cached) {
      return cached;
    }
    return [];
  });

  const [loading, setLoading] = useState<boolean>(() => {
    if (hasServerInitial) return false;
    return !peekPublicCache<AnnouncementItem[]>(ANNOUNCEMENTS_CACHE_KEY);
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (hasServerInitial && initialAnnouncements) {
      setPublicCache(ANNOUNCEMENTS_CACHE_KEY, sortAnnouncements(initialAnnouncements));
      return;
    }

    const fresh = getPublicCache<AnnouncementItem[]>(ANNOUNCEMENTS_CACHE_KEY);
    if (fresh) {
      setAnnouncements(fresh);
      setLoading(false);
      return;
    }

    let isMounted = true;

    const load = async () => {
      try {
        const next = await fetchWithPublicCache<AnnouncementItem[]>(
          ANNOUNCEMENTS_CACHE_KEY,
          async () => {
            const response = await fetch("/api/announcements");
            const json = (await response.json()) as ApiResponse<AnnouncementItem[]>;
            return Array.isArray(json.data) ? sortAnnouncements(json.data) : [];
          }
        );

        if (isMounted) {
          setAnnouncements(next);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Failed to load announcements.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      isMounted = false;
    };
  }, [hasServerInitial, initialAnnouncements]);

  const rotatingAnnouncements = useMemo(() => announcements.slice(0, 3), [announcements]);

  return {
    announcements,
    rotatingAnnouncements,
    loading,
    error,
  };
}
