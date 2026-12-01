"use client";

import Image, { type ImageProps } from "next/image";
import { motion } from "motion/react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";
import { DURATION, EASE_REVEAL } from "@/lib/motion/constants";
import { cn } from "@/lib/utils";
import { CLIP_HIDDEN, CLIP_VISIBLE, type ClipRevealDirection } from "./clip-reveal";

export type ImageRevealProps = Omit<ImageProps, "fill"> & {
  /** Wrapper class. Must define the aspect ratio or height (e.g. "aspect-[4/3]"). */
  wrapperClassName?: string;
  direction?: ClipRevealDirection;
  delay?: number;
  duration?: number;
  /** Starting scale of the photo inside the mask. 1 disables the zoom. */
  scaleFrom?: number;
  immediate?: boolean;
  once?: boolean;
};

/**
 * A photo that reveals with a clip-path inset while gently settling from a
 * slight zoom. Always `fill`; size it with the wrapper. The outer wrapper is
 * what the viewport observer watches (unclipped); the clip-path sits on the
 * middle layer and the scale on the inner one. Reduced motion: fade.
 */
export function ImageReveal({
  wrapperClassName,
  className,
  direction = "up",
  delay = 0,
  duration = DURATION.revealSlow,
  scaleFrom = 1.12,
  immediate = false,
  once = true,
  alt,
  ...img
}: ImageRevealProps) {
  const reduced = usePrefersReducedMotion();
  const trigger = immediate ? { animate: "visible" } : { whileInView: "visible" };

  return (
    <motion.div
      className={cn("relative overflow-hidden bg-moss-100", wrapperClassName)}
      initial="hidden"
      {...trigger}
      viewport={{ once, amount: 0.25 }}
    >
      <motion.div
        className="absolute inset-0"
        variants={
          reduced
            ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
            : { hidden: { clipPath: CLIP_HIDDEN[direction] }, visible: { clipPath: CLIP_VISIBLE } }
        }
        transition={reduced ? { duration: 0.3, delay } : { duration, delay, ease: EASE_REVEAL }}
        style={reduced ? undefined : { willChange: "clip-path" }}
      >
        <motion.div
          className="absolute inset-0"
          variants={reduced ? undefined : { hidden: { scale: scaleFrom }, visible: { scale: 1 } }}
          transition={{ duration, delay, ease: EASE_REVEAL }}
          style={{ willChange: "transform" }}
        >
          <Image fill alt={alt} className={cn("object-cover", className)} {...img} />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
