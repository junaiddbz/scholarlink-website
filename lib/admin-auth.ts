import { NextRequest } from "next/server";
import type { DecodedIdToken } from "firebase-admin/auth";
import { adminAuth } from "@/lib/firebase-admin";

export const ADMIN_SESSION_COOKIE = "sl_admin_session";
export const ADMIN_SESSION_MAX_AGE_SECONDS = 3 * 60 * 60; // 3 hours
export const ADMIN_SESSION_MAX_AGE_MS = ADMIN_SESSION_MAX_AGE_SECONDS * 1000;
const MAX_LOGIN_AGE_FOR_SESSION_MINT_SECONDS = 5 * 60; // 5 minutes
const REVOCATION_CACHE_TTL_MS = 30_000; // 30s remote revocation cache (local JWT & 3h TTL checked every request)

const revocationVerifiedCache = new Map<string, number>();

function getRevocationCacheKey(uid: string, iat?: number) {
  return `${uid}:${typeof iat === "number" ? iat : 0}`;
}

export function invalidateAdminAuthCache(uid?: string) {
  if (!uid) {
    revocationVerifiedCache.clear();
    return;
  }
  const prefix = `${uid}:`;
  for (const key of revocationVerifiedCache.keys()) {
    if (key.startsWith(prefix)) {
      revocationVerifiedCache.delete(key);
    }
  }
}

function getAllowedEmails() {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function extractBearerToken(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  return authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
}

function assertAllowedAdminClaims(decoded: DecodedIdToken) {
  const email = decoded.email?.toLowerCase();
  const provider = decoded.firebase?.sign_in_provider;
  const allowlist = getAllowedEmails();

  if (allowlist.length > 0) {
    if (!email || !allowlist.includes(email)) {
      throw new Error("User is not allowed to access admin resources.");
    }
    if (provider === "google.com" && decoded.email_verified !== true) {
      throw new Error("Admin Google account must have a verified email address.");
    }
  } else if (process.env.NODE_ENV === "production") {
    // Fail closed in production if ADMIN_EMAILS is unset
    throw new Error("ADMIN_EMAILS is not configured on the server.");
  } else if (provider !== "password") {
    // In local dev without ADMIN_EMAILS set, block unconfigured Google sign-ins from /admin
    throw new Error(
      "Add your Gmail address to ADMIN_EMAILS in .env.local to sign in with Google as admin."
    );
  }

  // Hard 3-hour limit measured from the original password login (`auth_time`)
  const nowSec = Math.floor(Date.now() / 1000);
  if (
    typeof decoded.auth_time === "number" &&
    nowSec - decoded.auth_time > ADMIN_SESSION_MAX_AGE_SECONDS
  ) {
    throw new Error("Admin session expired. Please sign in again.");
  }

  return decoded;
}

export function getAdminSessionExpiresAtMs(decoded: DecodedIdToken): number {
  const authTimeSec =
    typeof decoded.auth_time === "number"
      ? decoded.auth_time
      : Math.floor(Date.now() / 1000);
  return (authTimeSec + ADMIN_SESSION_MAX_AGE_SECONDS) * 1000;
}

export async function createAdminSessionFromIdToken(idToken: string) {
  const decoded = await adminAuth.verifyIdToken(idToken, true);
  assertAllowedAdminClaims(decoded);

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    typeof decoded.auth_time === "number" &&
    nowSec - decoded.auth_time > MAX_LOGIN_AGE_FOR_SESSION_MINT_SECONDS
  ) {
    throw new Error("Recent sign-in required. Please sign in again.");
  }

  const sessionCookie = await adminAuth.createSessionCookie(idToken, {
    expiresIn: ADMIN_SESSION_MAX_AGE_MS,
  });

  return {
    sessionCookie,
    decoded,
    expiresAt: getAdminSessionExpiresAtMs(decoded),
  };
}

export async function verifyReviewerToken(request: NextRequest) {
  const token = extractBearerToken(request);
  if (!token) {
    throw new Error("Please sign in with Google before submitting a review.");
  }

  const decoded = await adminAuth.verifyIdToken(token);
  const provider = decoded.firebase?.sign_in_provider;

  if (provider !== "google.com") {
    throw new Error("Please sign in with your Google account to submit a review.");
  }

  if (!decoded.email) {
    throw new Error("A verified Google email address is required.");
  }

  return decoded;
}

export async function verifyGoogleUserToken(request: NextRequest) {
  const token = extractBearerToken(request);
  if (!token) {
    throw new Error("Please sign in with your Google account first.");
  }

  const decoded = await adminAuth.verifyIdToken(token);
  const provider = decoded.firebase?.sign_in_provider;

  if (provider !== "google.com") {
    throw new Error("Please sign in using your Google account.");
  }

  if (!decoded.email) {
    throw new Error("A verified Google email address is required.");
  }

  return {
    uid: decoded.uid,
    email: decoded.email.trim().toLowerCase(),
    name: typeof decoded.name === "string" ? decoded.name : null,
    picture: typeof decoded.picture === "string" ? decoded.picture : null,
  };
}

export async function requireAdmin(request: NextRequest) {
  const nowMs = Date.now();

  // 1. Primary path: HttpOnly browser-session cookie (3-hour server TTL)
  const sessionCookie = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (sessionCookie) {
    try {
      // Fast (~1ms) local cryptographic JWT verification + strict 3h auth_time check
      const decoded = await adminAuth.verifySessionCookie(sessionCookie, false);
      assertAllowedAdminClaims(decoded);

      const cacheKey = getRevocationCacheKey(decoded.uid, decoded.iat);
      const lastCheckedAt = revocationVerifiedCache.get(cacheKey);
      if (lastCheckedAt && nowMs - lastCheckedAt < REVOCATION_CACHE_TTL_MS) {
        return decoded;
      }

      // Periodically verify token revocation remotely against Firebase Auth
      const verified = await adminAuth.verifySessionCookie(sessionCookie, true);
      assertAllowedAdminClaims(verified);
      revocationVerifiedCache.set(cacheKey, nowMs);
      return verified;
    } catch {
      throw new Error("Admin session expired. Please sign in again.");
    }
  }

  // 2. Fallback path: Bearer ID token (also strictly subject to 3-hour auth_time cap)
  const token = extractBearerToken(request);
  if (token) {
    const decoded = await adminAuth.verifyIdToken(token, false);
    assertAllowedAdminClaims(decoded);

    const cacheKey = getRevocationCacheKey(decoded.uid, decoded.iat);
    const lastCheckedAt = revocationVerifiedCache.get(cacheKey);
    if (lastCheckedAt && nowMs - lastCheckedAt < REVOCATION_CACHE_TTL_MS) {
      return decoded;
    }

    const verified = await adminAuth.verifyIdToken(token, true);
    assertAllowedAdminClaims(verified);
    revocationVerifiedCache.set(cacheKey, nowMs);
    return verified;
  }

  throw new Error("Admin session missing or expired. Please sign in again.");
}
