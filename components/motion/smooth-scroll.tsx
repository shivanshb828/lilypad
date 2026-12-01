"use client";

import { ReactLenis } from "lenis/react";
import type { ReactNode } from "react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/**
 * Mounts Lenis smooth scrolling once at the root. In `root` mode ReactLenis
 * renders no DOM wrapper, so it is safe to render on the server and the
 * component tree never changes shape (swapping a wrapper in after mount would
 * remount every page element and restart their animations).
 *
 * Under prefers-reduced-motion, wheel smoothing is turned off so scrolling
 * is native; Lenis still handles anchor links.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  return (
    <ReactLenis root options={{ lerp: 0.1, duration: 1.1, smoothWheel: !reduced, anchors: true }}>
      {children}
    </ReactLenis>
  );
}
