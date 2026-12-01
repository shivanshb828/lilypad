"use client";

import { useReducedMotion } from "motion/react";

/**
 * True when the user prefers reduced motion. `null` on the server and during
 * the first render, which every primitive treats as "reduced" so nothing
 * animates before hydration (no flash, no layout shift).
 */
export function usePrefersReducedMotion(): boolean {
  const reduced = useReducedMotion();
  return reduced ?? false;
}
