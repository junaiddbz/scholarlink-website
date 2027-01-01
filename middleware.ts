import { NextResponse, type NextRequest } from "next/server";

const CANONICAL_HOST = "scholarlinktutors.com";

/**
 * Exact case-sensitive legacy uppercase paths -> canonical lowercase paths.
 * Handled here (rather than next.config redirects) because path-to-regexp
 * defaults to case-insensitive matching, which would cause a redirect loop.
 */
const CASE_REDIRECTS: Record<string, string> = {
  "/Courses": "/courses",
  "/Academic-Tutoring": "/academic-tutoring",
  "/Tutors": "/tutors",
  "/Admissions": "/admissions",
  "/Reviews": "/reviews",
  "/About": "/about",
  "/Request-Tutor": "/request-tutor",
  "/Become-a-Tutor": "/become-a-tutor",
  "/Privacy": "/privacy",
};

export function middleware(request: NextRequest) {
  const host = (request.headers.get("host") || "").toLowerCase();
  const { pathname, search } = request.nextUrl;

  const isWwwHost = host === `www.${CANONICAL_HOST}`;
  const mappedPath = CASE_REDIRECTS[pathname];

  if (isWwwHost || mappedPath) {
    const targetPath = mappedPath ?? pathname;
    const origin = isWwwHost ? `https://${CANONICAL_HOST}` : request.nextUrl.origin;
    return NextResponse.redirect(new URL(`${targetPath}${search}`, origin), 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|assets|__|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|llms.txt).*)",
  ],
};
