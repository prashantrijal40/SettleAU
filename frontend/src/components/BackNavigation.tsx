"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Tracks whether the user has performed at least one in-app client navigation
 * since the page was loaded.
 *
 * Why: `router.back()` is only safe when there is an in-app history entry to
 * return to. On a fresh load — a deep link, a new tab, or a page opened from a
 * shared link / social card — calling `router.back()` bounces the user OFF the
 * site (to the referrer) or does nothing. `window.history.length` can't tell the
 * difference (it counts unrelated prior sites in the same tab), so we track real
 * in-app navigations ourselves and fall back to a sensible route otherwise.
 *
 * The flag lives at module scope so it's shared across every "back" button and
 * resets automatically on a full page reload (a genuine fresh entry).
 */
let hasInAppHistory = false;

/** Router shape we need — kept minimal so any next/navigation router satisfies it. */
type MinimalRouter = { back: () => void; push: (href: string) => void };

/**
 * Go back if we arrived here via in-app navigation; otherwise navigate to a
 * sensible fallback so the user is never thrown off the site.
 */
export function safeBack(router: MinimalRouter, fallback: string = "/") {
  if (hasInAppHistory) router.back();
  else router.push(fallback);
}

/** True when there's a real in-app history entry behind the current page. */
export function canGoBackInApp() {
  return hasInAppHistory;
}

/**
 * Mounted once near the root. Flips the flag on the first route change after the
 * initial load — i.e. once the user has actually navigated within the app.
 */
export function BackNavigationTracker() {
  const pathname = usePathname();
  const isInitialLoad = useRef(true);

  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }
    hasInAppHistory = true;
  }, [pathname]);

  return null;
}
