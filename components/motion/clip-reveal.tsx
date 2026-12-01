"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";
import { DURATION, EASE_REVEAL } from "@/lib/motion/constants";

export type ClipRevealDirection = "up" | "down" | "left" | "right";

/**
 * Four explicit percentages so motion interpolates like-for-like units.
 * Mixing "100%" with a unitless "0" produces invalid mid-frames.
 */
export const CLIP_HIDDEN: Record<ClipRevealDirection, string> = {
  up: "inset(100% 0% 0% 0%)",
  down: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
};
export const CLIP_VISIBLE = "inset(0% 0% 0% 0%)";

export type ClipRevealProps = Omit<
  HTMLMotionProps<"div">,
  "initial" | "animate" | "whileInView" | "variants"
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
 *
 * The viewport observer watches the outer, unclipped wrapper. The clip-path
 * lives on an inner element because IntersectionObserver measures the
 * visible area of the observed box, and a fully clipped box never reaches
 * the threshold. Reduced motion: a 300ms opacity fade.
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
  className,
  ...rest
}: ClipRevealProps) {
  const reduced = usePrefersReducedMotion();
  const trigger = immediate ? { animate: "visible" } : { whileInView: "visible" };

  return (
    <motion.div
      initial="hidden"
      {...trigger}
      viewport={{ once, amount }}
      className={className}
      style={style}
      {...rest}
    >
      <motion.div
        variants={
          reduced
            ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
            : { hidden: { clipPath: CLIP_HIDDEN[direction] }, visible: { clipPath: CLIP_VISIBLE } }
        }
        transition={reduced ? { duration: 0.3, delay } : { duration, delay, ease: EASE_REVEAL }}
        style={reduced ? undefined : { willChange: "clip-path" }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
