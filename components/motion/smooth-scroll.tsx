"use client";

import { ReactLenis } from "lenis/react";
import { useSyncExternalStore, type ReactNode } from "react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

const subscribeNoop = () => () => {};

/**
 * Mounts Lenis smooth scrolling once at the root. Disabled entirely under
 * prefers-reduced-motion (native scrolling) and on the server so the first
 * client render matches the server markup.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  if (!mounted || reduced) return <>{children}</>;

  return (
    <ReactLenis root options={{ lerp: 0.1, duration: 1.1, smoothWheel: true, anchors: true }}>
      {children}
    </ReactLenis>
  );
}
