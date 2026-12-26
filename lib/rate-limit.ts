import { NextRequest, NextResponse } from "next/server";

interface RateLimitOptions {
  /** Logical endpoint bucket name (e.g. "reviews-submit", "admin-session") */
  key: string;
  /** Maximum allowed requests per IP within `windowMs` */
  limit: number;
  /** Sliding window duration in milliseconds */
  windowMs: number;
}

const buckets = new Map<string, number[]>();
const MAX_BUCKETS = 2000;
let lastSweepAt = 0;

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp =
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim();
  return realIp || "local";
}

function sweepStaleBuckets(now: number, maxWindowMs: number) {
  if (buckets.size < MAX_BUCKETS && now - lastSweepAt < 60_000) {
    return;
  }
  lastSweepAt = now;
  const cutoff = now - maxWindowMs;
  for (const [bucketKey, timestamps] of buckets.entries()) {
    const active = timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      buckets.delete(bucketKey);
    } else {
      buckets.set(bucketKey, active);
    }
  }
}

export function isSameOriginRequest(request: NextRequest): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const expectedHosts = new Set<string>();

    if (request.nextUrl.host) {
      expectedHosts.add(request.nextUrl.host.toLowerCase());
    }
    const hostHeader = request.headers.get("host");
    if (hostHeader) {
      expectedHosts.add(hostHeader.toLowerCase());
    }
    const forwardedHost = request.headers.get("x-forwarded-host");
    if (forwardedHost) {
      for (const h of forwardedHost.split(",")) {
        const cleaned = h.trim().toLowerCase();
        if (cleaned) expectedHosts.add(cleaned);
      }
    }

    return expectedHosts.has(originHost);
  } catch {
    return false;
  }
}

/**
 * Guards public write, upload-signing, and auth endpoints with a same-origin
 * check plus a per-IP sliding-window rate limit.
 *
 * Returns a `NextResponse` (403 or 429) if blocked, or `null` if permitted.
 */
export function guardPublicMutation(
  request: NextRequest,
  options: RateLimitOptions
): NextResponse | null {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Cross-origin requests are not permitted." },
      { status: 403 }
    );
  }

  const now = Date.now();
  sweepStaleBuckets(now, Math.max(options.windowMs, 15 * 60 * 1000));

  const ip = getClientIp(request);
  const bucketKey = `${options.key}:${ip}`;
  const cutoff = now - options.windowMs;
  const recent = (buckets.get(bucketKey) ?? []).filter((ts) => ts > cutoff);

  if (recent.length >= options.limit) {
    const oldestActive = recent[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldestActive + options.windowMs - now) / 1000)
    );
    buckets.set(bucketKey, recent);

    return NextResponse.json(
      {
        ok: false,
        error: "Too many requests. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  recent.push(now);
  buckets.set(bucketKey, recent);
  return null;
}
