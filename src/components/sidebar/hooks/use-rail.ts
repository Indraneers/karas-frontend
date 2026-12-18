import { useSyncExternalStore } from "react";

/**
 * Tablet widths (and any touch-first screen wider than a phone) get the icon
 * rail on every page, so the layout never jumps between pages. Desktop keeps
 * the full sidebar; phones get the drawer.
 */
export const RAIL_QUERY = "(min-width: 768px) and (max-width: 1279.98px), (min-width: 768px) and (pointer: coarse)";

function subscribe(cb: () => void) {
  const mql = window.matchMedia(RAIL_QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

export function useTabletRail(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(RAIL_QUERY).matches,
    () => false,
  );
}
