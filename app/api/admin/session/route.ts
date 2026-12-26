import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { guardPublicMutation } from "@/lib/rate-limit";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionFromIdToken,
  invalidateAdminAuthCache,
} from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  const blocked = guardPublicMutation(request, {
    key: "admin-session",
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (blocked) {
    return blocked;
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      idToken?: string;
    } | null;
    const idToken = typeof body?.idToken === "string" ? body.idToken.trim() : "";

    if (!idToken) {
      return NextResponse.json(
        { ok: false, error: "Missing sign-in token." },
        { status: 400 }
      );
    }

    const { sessionCookie, decoded, expiresAt } =
      await createAdminSessionFromIdToken(idToken);

    const response = NextResponse.json({
      ok: true,
      uid: decoded.uid,
      email: decoded.email ?? null,
      expiresAt,
    });

    // Session cookie (intentionally omits maxAge & expires so it clears on browser close)
    response.cookies.set({
      name: ADMIN_SESSION_COOKIE,
      value: sessionCookie,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return response;
  } catch (error) {
    const response = NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Unable to start admin session.",
      },
      { status: 401 }
    );
    response.cookies.set({
      name: ADMIN_SESSION_COOKIE,
      value: "",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  }
}

export async function DELETE(request: NextRequest) {
  const sessionCookie = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (sessionCookie) {
    try {
      const decoded = await adminAuth.verifySessionCookie(sessionCookie);
      invalidateAdminAuthCache(decoded.sub);
      await adminAuth.revokeRefreshTokens(decoded.sub);
    } catch {
      invalidateAdminAuthCache();
      // Cookie already invalid/expired — still clear it below
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
