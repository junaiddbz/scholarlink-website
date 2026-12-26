"use client";

import { useEffect, useMemo, useState } from "react";
import { REVIEWS, type ReviewItem } from "@/lib/reviews";
import {
  fetchWithPublicCache,
  getPublicCache,
  peekPublicCache,
  setPublicCache,
} from "@/hooks/public-data-cache";

interface ApiResponse<T> {
  data: T;
}

const REVIEWS_CACHE_KEY = "public:reviews";

export function useReviewsData(initialReviews?: ReviewItem[]) {
  const hasServerInitial = Array.isArray(initialReviews) && initialReviews.length > 0;

  const [reviews, setReviews] = useState<ReviewItem[]>(() => {
    if (hasServerInitial && initialReviews) {
      return initialReviews;
    }
    const cached = peekPublicCache<ReviewItem[]>(REVIEWS_CACHE_KEY);
    if (cached) {
      return cached;
    }
    return REVIEWS.filter((item) => item.isPublished);
  });

  const [loading, setLoading] = useState<boolean>(() => {
    if (hasServerInitial) return false;
    return !peekPublicCache<ReviewItem[]>(REVIEWS_CACHE_KEY);
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (hasServerInitial && initialReviews) {
      setPublicCache(REVIEWS_CACHE_KEY, initialReviews);
      return;
    }

    const fresh = getPublicCache<ReviewItem[]>(REVIEWS_CACHE_KEY);
    if (fresh) {
      setReviews(fresh);
      setLoading(false);
      return;
    }

    let isMounted = true;

    const load = async () => {
      try {
        const next = await fetchWithPublicCache<ReviewItem[]>(
          REVIEWS_CACHE_KEY,
          async () => {
            const response = await fetch("/api/reviews");
            const json = (await response.json()) as ApiResponse<ReviewItem[]>;
            return Array.isArray(json.data)
              ? json.data
              : REVIEWS.filter((item) => item.isPublished);
          }
        );

        if (isMounted) {
          setReviews(next);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Failed to load reviews.");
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
  }, [hasServerInitial, initialReviews]);

  const featuredReviews = useMemo(() => {
    const featured = reviews.filter((item) => item.isFeatured);
    return featured.length ? featured : reviews;
  }, [reviews]);

  return { reviews, featuredReviews, loading, error };
}
