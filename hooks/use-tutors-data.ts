"use client";

import { useEffect, useMemo, useState } from "react";
import {
  isLeadTutor,
  sortTutorsByRank,
  TUTOR_MEMBERS,
  type TutorMember,
} from "@/lib/tutors";
import {
  fetchWithPublicCache,
  getPublicCache,
  peekPublicCache,
  setPublicCache,
} from "@/hooks/public-data-cache";

interface ApiResponse<T> {
  data: T;
}

const TUTORS_CACHE_KEY = "public:tutors";

export function useTutorsData(initialTutors?: TutorMember[]) {
  const hasServerInitial = Array.isArray(initialTutors) && initialTutors.length > 0;

  const [tutors, setTutors] = useState<TutorMember[]>(() => {
    if (hasServerInitial && initialTutors) {
      return initialTutors;
    }
    const cached = peekPublicCache<TutorMember[]>(TUTORS_CACHE_KEY);
    if (cached) {
      return cached;
    }
    return TUTOR_MEMBERS;
  });

  const [loading, setLoading] = useState<boolean>(() => {
    if (hasServerInitial) return false;
    return !peekPublicCache<TutorMember[]>(TUTORS_CACHE_KEY);
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (hasServerInitial && initialTutors) {
      setPublicCache(TUTORS_CACHE_KEY, initialTutors);
      return;
    }

    const fresh = getPublicCache<TutorMember[]>(TUTORS_CACHE_KEY);
    if (fresh) {
      setTutors(fresh);
      setLoading(false);
      return;
    }

    let isMounted = true;

    const load = async () => {
      try {
        const next = await fetchWithPublicCache<TutorMember[]>(
          TUTORS_CACHE_KEY,
          async () => {
            const response = await fetch("/api/tutors");
            const json = (await response.json()) as ApiResponse<TutorMember[]>;
            return Array.isArray(json.data) ? json.data : TUTOR_MEMBERS;
          }
        );

        if (isMounted) {
          setTutors(next);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Failed to load tutors data.");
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
  }, [hasServerInitial, initialTutors]);

  const rankedTutors = useMemo(() => sortTutorsByRank(tutors), [tutors]);

  const leadTutors = useMemo(
    () => rankedTutors.filter((member) => isLeadTutor(member)),
    [rankedTutors]
  );

  const subjectTutors = useMemo(
    () => rankedTutors.filter((member) => !isLeadTutor(member)),
    [rankedTutors]
  );

  return { tutors: rankedTutors, leadTutors, subjectTutors, loading, error };
}
