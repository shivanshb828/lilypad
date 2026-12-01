/**
 * Shared motion values. Keep in sync with --ease-reveal in app/globals.css.
 * Only animate transform, opacity, and clip-path.
 */
export const EASE_REVEAL = [0.77, 0, 0.175, 1] as const;
export const EASE_OUT_SOFT = [0.22, 1, 0.36, 1] as const;

export const DURATION = {
  fast: 0.18,
  base: 0.32,
  reveal: 1.0,
  revealSlow: 1.2,
} as const;

export const STAGGER = {
  lines: 0.09,
  cards: 0.08,
} as const;
