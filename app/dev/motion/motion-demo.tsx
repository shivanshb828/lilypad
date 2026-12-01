"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ClipReveal,
  HeroReveal,
  ImageReveal,
  LineReveal,
  usePrefersReducedMotion,
} from "@/components/motion";
import { Button } from "@/components/ui/button";
import { LISTING_IMAGES, MARKETING_IMAGES, unsplash } from "@/lib/images";

function Section({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="container-site border-t border-border py-20"
      aria-labelledby={`${id}-h`}
    >
      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 id={`${id}-h`} className="font-display text-display-sm">
            {title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">{note}</p>
        </div>
        <div className="md:col-span-8">{children}</div>
      </div>
    </section>
  );
}

export function MotionDemo() {
  const reduced = usePrefersReducedMotion();
  const [key, setKey] = useState(0);
  const img = (i: number) => LISTING_IMAGES[i % LISTING_IMAGES.length]!;

  return (
    <main>
      <div className="container-site py-12">
        <p className="eyebrow">components/motion</p>
        <h1 className="mt-3 font-display text-display-lg">Motion primitives</h1>
        <p className="mt-4 max-w-2xl text-lead text-muted">
          Each primitive animates only clip-path, transform, and opacity, reserves its space, and
          falls back to a short fade under reduced motion.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
          <span
            className="rounded-xs border border-border px-2 py-1"
            data-testid="reduced-motion-state"
          >
            prefers-reduced-motion: {reduced ? "reduce" : "no-preference"}
          </span>
          <Button variant="secondary" size="sm" onClick={() => setKey((k) => k + 1)}>
            Replay in-view reveals
          </Button>
          <Link href="/" className="text-pad underline-offset-4 hover:underline">
            Trigger a route transition (home)
          </Link>
        </div>
      </div>

      <div key={key}>
        <Section
          id="hero-reveal"
          title="HeroReveal"
          note="Full-bleed image. Grows from a rounded shape at the center on mount, then expands to the full bleed as you scroll through the first viewport. Content parallaxes slightly."
        >
          <div className="overflow-hidden rounded-sm border border-border">
            <HeroReveal
              src={unsplash(MARKETING_IMAGES.heroAlt.id, { w: 1600 })}
              alt={MARKETING_IMAGES.heroAlt.alt}
              className="h-[120svh]"
              priority={false}
            >
              <div className="p-8 text-white md:p-12">
                <LineReveal
                  as="h3"
                  immediate
                  delay={0.5}
                  lines={["Scroll to expand", "the frame."]}
                  className="font-display text-display-lg text-white"
                />
              </div>
            </HeroReveal>
          </div>
        </Section>

        <Section
          id="line-reveal"
          title="LineReveal"
          note="Explicit lines in overflow-hidden masks slide up with a 90ms stagger. Authors choose the line breaks so the mask never clips a wrapped word."
        >
          <LineReveal
            as="h3"
            lines={["Your summer place,", "verified and protected.", "Every host a student."]}
            className="font-display text-display-xl"
            data-testid="line-reveal"
          />
        </Section>

        <Section
          id="clip-reveal"
          title="ClipReveal"
          note="Any block. Reveals from an edge with clip-path: inset(). Directions: up, down, left, right."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {(["up", "down", "left", "right"] as const).map((d, i) => (
              <ClipReveal
                key={d}
                direction={d}
                delay={i * 0.1}
                className="rounded-sm bg-pad-mist p-6"
              >
                <p className="eyebrow">direction</p>
                <p className="mt-1 font-display text-display-sm">{d}</p>
              </ClipReveal>
            ))}
          </div>
        </Section>

        <Section
          id="image-reveal"
          title="ImageReveal"
          note="Photo in a clipped frame, settling from a 1.12 scale to 1 as it reveals. Used by ListingCard; the photo is also a shared element for the detail page."
        >
          <div className="grid gap-4 sm:grid-cols-3" data-testid="image-reveal-grid">
            {[0, 1, 2].map((i) => (
              <ImageReveal
                key={i}
                src={unsplash(img(i).id, { w: 800 })}
                alt={img(i).alt}
                sizes="30vw"
                wrapperClassName="aspect-[4/3] rounded-sm"
                delay={i * 0.08}
              />
            ))}
          </div>
        </Section>

        <Section
          id="page-transition"
          title="PageTransition"
          note="Route changes run a clip-path wipe: the old view shrinks upward, the new one reveals upward, and the pad-deep group background shows through the gap. ListingCard photos morph into the listing hero via SharedElement."
        >
          <div className="flex flex-wrap gap-3">
            <Link
              href="/"
              className="rounded-sm border border-pond-ink px-4 py-2 text-sm hover:bg-pad-mist"
            >
              Go home (wipe)
            </Link>
            <Link
              href="/dev/ui"
              className="rounded-sm border border-pond-ink px-4 py-2 text-sm hover:bg-pad-mist"
            >
              Go to UI gallery (wipe)
            </Link>
          </div>
        </Section>
      </div>
    </main>
  );
}
