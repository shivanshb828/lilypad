"use client";

import Image from "next/image";
import { animate, motion, useMotionValue, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";
import { EASE_REVEAL } from "@/lib/motion/constants";
import { cn } from "@/lib/utils";

export type HeroRevealProps = {
  src: string;
  alt: string;
  /** Content layered over the image (headline, search). */
  children?: ReactNode;
  className?: string;
  /** Inset (percent of viewport) once the mount reveal finishes, before scroll expands it. */
  insetPercent?: number;
  /** Corner radius in px at the end of the mount reveal. */
  radius?: number;
  priority?: boolean;
};

/**
 * Full-bleed hero image revealed with a large clip-path. On mount the image
 * grows from a small rounded shape at the center to a rounded rectangle; as
 * the user scrolls the first viewport the rectangle expands to the full
 * bleed. The section is 140svh tall so the expansion has scroll room without
 * layout shift. Reduced motion: static full-bleed image with a short fade.
 */
export function HeroReveal({
  src,
  alt,
  children,
  className,
  insetPercent = 6,
  radius = 28,
  priority = true,
}: HeroRevealProps) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  // 0 -> 1 during the mount reveal.
  const mount = useMotionValue(0);
  useEffect(() => {
    if (reduced) {
      mount.set(1);
      return;
    }
    const controls = animate(mount, 1, { duration: 1.2, ease: EASE_REVEAL, delay: 0.1 });
    return () => controls.stop();
  }, [mount, reduced]);

  const clipPath = useTransform([mount, scrollYProgress], (values) => {
    const m = values[0] as number;
    const s = values[1] as number;
    const scrollT = Math.min(1, s / 0.6);
    const insetAfterMount = 46 - (46 - insetPercent) * m;
    const inset = insetAfterMount * (1 - scrollT);
    const r = (radius + (1 - m) * 480) * (1 - scrollT);
    return `inset(${inset.toFixed(2)}% round ${r.toFixed(1)}px)`;
  });
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  // At rest the image is inset by `insetPercent`; keep the content inside
  // that frame by translating it (transform only, no layout change), and let
  // it drift back to the full-bleed position as the frame expands. It stops
  // there: the content sits at the bottom of an overflow-hidden frame, so any
  // further downward drift would clip interactive children (the hero search).
  const contentX = useTransform(scrollYProgress, [0, 0.6], [`${insetPercent}vw`, "0vw"]);
  const contentY = useTransform(scrollYProgress, [0, 0.6], [`-${insetPercent}svh`, "0svh"]);
  const contentOpacity = useTransform(mount, [0, 0.5, 1], [0, 0, 1]);

  return (
    <section ref={ref} className={cn("relative h-[140svh]", className)}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div
          className="absolute inset-0 bg-pad-deep"
          style={reduced ? undefined : { clipPath, willChange: "clip-path" }}
          initial={reduced ? { opacity: 0 } : false}
          animate={reduced ? { opacity: 1 } : undefined}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className="absolute inset-0"
            style={reduced ? undefined : { scale: imageScale }}
          >
            <Image
              src={src}
              alt={alt}
              fill
              priority={priority}
              sizes="100vw"
              className="object-cover"
            />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-t from-pond-ink/75 via-pond-ink/25 to-pond-ink/5" />
        </motion.div>

        <motion.div
          className="relative z-10 flex h-full flex-col justify-end"
          style={reduced ? undefined : { x: contentX, y: contentY, opacity: contentOpacity }}
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}
