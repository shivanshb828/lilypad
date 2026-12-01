import { ViewTransition, type ReactNode } from "react";

/**
 * Route transition boundary. Wrap route content once (in the root layout).
 * Next.js navigations are React transitions, so this activates the browser
 * View Transitions API with the `page-wipe` class; CSS in app/globals.css
 * performs a clip-path wipe in --pad-deep. Reduced motion disables it in CSS.
 *
 * Shared-element morphs (listing card photo -> detail hero) use
 * <SharedElement name="listing-hero-<id>"> on both ends.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition default="page-wipe" enter="page-wipe" exit="page-wipe">
      {children}
    </ViewTransition>
  );
}

export function SharedElement({ name, children }: { name: string; children: ReactNode }) {
  return (
    <ViewTransition name={name} share="shared-morph" default="none">
      {children}
    </ViewTransition>
  );
}
