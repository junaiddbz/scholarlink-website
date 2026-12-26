import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  getAdminSessionExpiresAtMs,
  requireAdmin,
} from "@/lib/admin-auth";

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    return NextResponse.json({
      ok: true,
      uid: admin.uid,
      email: admin.email ?? null,
      expiresAt: getAdminSessionExpiresAtMs(admin),
    });
  } catch (error) {
    const response = NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Unauthorized.",
      },
      { status: 401 }
    );

    if (request.cookies.has(ADMIN_SESSION_COOKIE)) {
      response.cookies.set({
        name: ADMIN_SESSION_COOKIE,
        value: "",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }

    return response;
  }
}
