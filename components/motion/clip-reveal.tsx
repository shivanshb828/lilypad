"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";
import { DURATION, EASE_REVEAL } from "@/lib/motion/constants";

export type ClipRevealDirection = "up" | "down" | "left" | "right";

const HIDDEN: Record<ClipRevealDirection, string> = {
  up: "inset(100% 0 0 0)",
  down: "inset(0 0 100% 0)",
  left: "inset(0 100% 0 0)",
  right: "inset(0 0 0 100%)",
};
const VISIBLE = "inset(0 0 0 0)";

export type ClipRevealProps = Omit<
  HTMLMotionProps<"div">,
  "initial" | "animate" | "whileInView"
> & {
  /** Edge the content reveals from. "up" means the content slides into view from the bottom edge. */
  direction?: ClipRevealDirection;
  delay?: number;
  duration?: number;
  /** Fraction of the element that must be visible before revealing. */
  amount?: number;
  /** Reveal only the first time it enters the viewport. */
  once?: boolean;
  /** Animate immediately on mount instead of waiting for viewport entry. */
  immediate?: boolean;
};

/**
 * Reveals its children with an animated `clip-path: inset(...)` when they
 * enter the viewport. Space is always reserved, so there is no layout shift.
 * Reduced motion: a 300ms opacity fade.
 */
export function ClipReveal({
  direction = "up",
  delay = 0,
  duration = DURATION.reveal,
  amount = 0.2,
  once = true,
  immediate = false,
  children,
  style,
  ...rest
}: ClipRevealProps) {
  const reduced = usePrefersReducedMotion();

  if (reduced) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        {...(immediate ? { animate: { opacity: 1 } } : { whileInView: { opacity: 1 } })}
        viewport={{ once, amount }}
        transition={{ duration: 0.3, delay }}
        style={style}
        {...rest}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ clipPath: HIDDEN[direction] }}
      {...(immediate ? { animate: { clipPath: VISIBLE } } : { whileInView: { clipPath: VISIBLE } })}
      viewport={{ once, amount }}
      transition={{ duration, delay, ease: EASE_REVEAL }}
      style={{ willChange: "clip-path", ...style }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
