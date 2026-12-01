"use client";

import { Component, type ReactNode } from "react";

type Props = { children: ReactNode; fallback?: ReactNode };
type State = { failed: boolean };

/**
 * MapLibre throws synchronously when WebGL is unavailable (some headless and
 * remote-desktop browsers). The list must keep working, so the map degrades
 * to a plain panel instead of taking the page down.
 */
export class MapErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.error("[map] failed to initialise", error);
  }

  override render() {
    if (this.state.failed) {
      return (
        this.props.fallback ?? (
          <div
            role="note"
            className="flex h-full min-h-64 items-center justify-center border border-border bg-moss-50 p-6 text-center text-sm text-muted"
          >
            The map could not load in this browser. Results are still listed.
          </div>
        )
      );
    }
    return this.props.children;
  }
}
