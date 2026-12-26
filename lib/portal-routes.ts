/**
 * Canonical route constants for all non-public Scholarlink portals.
 * Keeps Tutor Portal, Admin Studio, and Portal Hub paths synchronized everywhere.
 */
export const PORTAL_ROUTES = {
  hub: "/portal",
  tutor: "/portal/tutor",
  admin: "/portal/admin",
  adminLogin: "/portal/admin/login",
  adminPrograms: "/portal/admin/programs",
  adminTutors: "/portal/admin/tutors",
  adminReviews: "/portal/admin/reviews",
  adminRequests: "/portal/admin/requests",
  adminAnnouncements: "/portal/admin/announcements",
} as const;

export function isPortalPath(pathname?: string | null): boolean {
  return Boolean(pathname && (pathname === "/portal" || pathname.startsWith("/portal/")));
}

export function isAdminStudioPath(pathname?: string | null): boolean {
  return Boolean(
    pathname &&
      (pathname === PORTAL_ROUTES.admin ||
        (pathname.startsWith(`${PORTAL_ROUTES.admin}/`) &&
          pathname !== PORTAL_ROUTES.adminLogin))
  );
}
