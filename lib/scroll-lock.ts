let activeScrollLocks = 0;

/**
 * Reference-counted scroll lock safe for nested drawers/modals and frequent re-renders.
 * Never snapshots `document.body.style.overflow` (which caused deadlocks when two
 * overlays were mounted simultaneously).
 */
export function acquireScrollLock(): () => void {
  if (typeof document === "undefined") {
    return () => {};
  }

  activeScrollLocks += 1;
  if (activeScrollLocks === 1) {
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.documentElement.style.overflow = "hidden";
  }

  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    activeScrollLocks = Math.max(0, activeScrollLocks - 1);
    if (activeScrollLocks === 0) {
      document.body.style.overflow = "";
      document.body.style.overscrollBehavior = "";
      document.documentElement.style.overflow = "";
    }
  };
}
