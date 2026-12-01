"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageReveal, SharedElement } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { PlaceholderImage } from "@/lib/images";
import { unsplash } from "@/lib/images";
import { cn } from "@/lib/utils";

/**
 * One large photo (the shared element from the card) plus up to four small
 * ones. "Show all photos" opens every photo in a scrollable dialog.
 */
export function ListingGallery({ slug, photos }: { slug: string; photos: PlaceholderImage[] }) {
  const [open, setOpen] = useState(false);
  const cover = photos[0];
  const small = photos.slice(1, 5);
  const stacked = small.length <= 2;

  return (
    <div className="relative">
      <div className="grid gap-2 md:grid-cols-[2fr_1fr_1fr] md:grid-rows-2">
        <div className="md:row-span-2">
          <SharedElement name={`listing-hero-${slug}`}>
            {cover ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-moss-100 md:h-full">
                <Image
                  src={unsplash(cover.id, { w: 1800 })}
                  alt={cover.alt}
                  fill
                  priority
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="aspect-[4/3] rounded-sm bg-moss-100" />
            )}
          </SharedElement>
        </div>
        {small.map((p, i) => {
          const wide = stacked || (small.length % 2 === 1 && i === small.length - 1);
          return (
            <ImageReveal
              key={p.id}
              src={unsplash(p.id, { w: 900 })}
              alt={p.alt}
              sizes="(min-width: 768px) 25vw, 50vw"
              wrapperClassName={cn("aspect-[4/3] rounded-sm", wide && "md:col-span-2")}
              delay={0.1 + i * 0.08}
              duration={0.9}
              immediate
            />
          );
        })}
      </div>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="All photos"
        description={`${photos.length} photos`}
        className="max-w-3xl"
        trigger={
          <Button variant="secondary" size="sm" className="absolute right-3 bottom-3 bg-white">
            Show all photos
          </Button>
        }
      >
        <ul className="grid max-h-[70svh] gap-3 overflow-y-auto pr-1" data-lenis-prevent>
          {photos.map((p) => (
            <li key={p.id} className="relative aspect-[4/3] overflow-hidden rounded-sm bg-moss-100">
              <Image
                src={unsplash(p.id, { w: 1600 })}
                alt={p.alt}
                fill
                sizes="(min-width: 768px) 48rem, 100vw"
                className="object-cover"
              />
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
