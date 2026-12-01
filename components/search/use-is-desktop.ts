"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/**
 * True at Tailwind's `lg` breakpoint and up. False on the server and during
 * hydration, so the map (which needs the browser anyway) mounts only once the
 * client knows which layout it is in. Avoids running a second hidden MapLibre
 * instance on phones.
 */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
