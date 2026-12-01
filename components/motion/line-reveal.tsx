"use client";

import { motion } from "motion/react";
import { createElement, type ReactNode } from "react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";
import { DURATION, EASE_REVEAL, STAGGER } from "@/lib/motion/constants";
import { cn } from "@/lib/utils";

type Tag = "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";

export type LineRevealProps = {
  /** Explicit lines. Authors control line breaks so the mask never clips mid-wrap. */
  lines: ReactNode[];
  as?: Tag;
  className?: string;
  /** Class applied to each visible line (e.g. "block"). */
  lineClassName?: string;
  delay?: number;
  stagger?: number;
  duration?: number;
  /** Animate on mount rather than on viewport entry. Use for above-the-fold headlines. */
  immediate?: boolean;
  once?: boolean;
  id?: string;
  "data-testid"?: string;
};

/**
 * Masked line-by-line headline reveal. Each line sits in an overflow-hidden
 * wrapper and slides up into place. Reduced motion: lines fade in together.
 */
export function LineReveal({
  lines,
  as = "h2",
  className,
  lineClassName,
  delay = 0,
  stagger = STAGGER.lines,
  duration = DURATION.reveal,
  immediate = false,
  once = true,
  ...rest
}: LineRevealProps) {
  const reduced = usePrefersReducedMotion();
  const trigger = immediate ? { animate: "visible" } : { whileInView: "visible" };

  const children = lines.map((line, i) => (
    <span key={i} className="line-mask">
      <motion.span
        className={cn("block", lineClassName)}
        variants={
          reduced
            ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
            : { hidden: { y: "110%" }, visible: { y: "0%" } }
        }
        transition={
          reduced
            ? { duration: 0.3, delay }
            : { duration, delay: delay + i * stagger, ease: EASE_REVEAL }
        }
      >
        {line}
      </motion.span>
    </span>
  ));

  const MotionTag = motion[as];
  return createElement(
    MotionTag,
    {
      ...rest,
      className,
      initial: "hidden",
      ...trigger,
      viewport: { once, amount: 0.4 },
    },
    children,
  );
}
