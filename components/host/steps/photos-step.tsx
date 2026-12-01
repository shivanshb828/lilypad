"use client";

import Image from "next/image";
import { useState } from "react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui";
import { LISTING_IMAGES, unsplash, type PlaceholderImage } from "@/lib/images";
import { MAX_PHOTOS, MIN_PHOTOS } from "@/lib/host/listing.schema";
import { cn } from "@/lib/utils";
import type { StepProps } from "./types";

const INITIAL_VISIBLE = 18;

export function PhotosStep({ form }: StepProps) {
  const { control, formState } = form;
  const [showAll, setShowAll] = useState(false);
  const library = showAll ? LISTING_IMAGES : LISTING_IMAGES.slice(0, INITIAL_VISIBLE);

  return (
    <Controller
      name="photos"
      control={control}
      render={({ field }) => {
        const selected: PlaceholderImage[] = field.value;
        const indexOf = (id: string) => selected.findIndex((p) => p.id === id);
        const toggle = (photo: PlaceholderImage) => {
          const i = indexOf(photo.id);
          if (i >= 0) field.onChange(selected.filter((p) => p.id !== photo.id));
          else if (selected.length < MAX_PHOTOS)
            field.onChange([...selected, { id: photo.id, alt: photo.alt }]);
        };
        const makeCover = (id: string) => {
          const i = indexOf(id);
          if (i <= 0) return;
          const next = [...selected];
          const [p] = next.splice(i, 1);
          if (p) next.unshift(p);
          field.onChange(next);
        };
        const full = selected.length >= MAX_PHOTOS;

        return (
          <div className="grid gap-6 [&>*]:min-w-0">
            <div>
              <p className="text-sm font-medium text-pond-ink">
                Choose photos
                <span className="ml-1 text-lotus-deep" aria-hidden="true">
                  *
                </span>
              </p>
              <p className="mt-1 text-caption text-muted" id="photos-hint">
                {MIN_PHOTOS} to {MAX_PHOTOS} photos; the first one is the cover. {selected.length}{" "}
                of {MAX_PHOTOS} selected.
              </p>
              {formState.errors.photos?.message ? (
                <p role="alert" className="mt-2 text-caption text-danger">
                  {formState.errors.photos.message}
                </p>
              ) : null}
            </div>

            <ul
              className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6"
              aria-describedby="photos-hint"
              data-testid="photo-grid"
            >
              {library.map((photo) => {
                const i = indexOf(photo.id);
                const pressed = i >= 0;
                return (
                  <li key={photo.id}>
                    <button
                      type="button"
                      aria-pressed={pressed}
                      aria-label={pressed ? `${photo.alt}, selected as photo ${i + 1}` : photo.alt}
                      disabled={!pressed && full}
                      onClick={() => toggle(photo)}
                      className={cn(
                        "relative block aspect-[4/3] w-full overflow-hidden rounded-sm border-2 bg-moss-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pad disabled:cursor-not-allowed disabled:opacity-40",
                        pressed ? "border-pad-deep" : "border-transparent hover:border-moss-300",
                      )}
                    >
                      <Image
                        src={unsplash(photo.id, { w: 480, q: 60 })}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 16vw, (min-width: 640px) 25vw, 33vw"
                        className="object-cover"
                      />
                      {pressed ? (
                        <span className="absolute top-1.5 left-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded-xs bg-pad-deep px-1.5 text-[12px] font-medium text-white">
                          {i === 0 ? "Cover" : i + 1}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
            {!showAll ? (
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowAll(true)}
                >
                  Show {LISTING_IMAGES.length - INITIAL_VISIBLE} more
                </Button>
              </div>
            ) : null}

            {selected.length > 0 ? (
              <div className="border-t border-border pt-5">
                <p className="text-sm font-medium text-pond-ink">Order</p>
                <ol className="mt-3 divide-y divide-border">
                  {selected.map((p, i) => (
                    <li key={p.id} className="flex items-center gap-4 py-2.5 text-sm">
                      <span className="w-14 shrink-0 text-caption text-muted">
                        {i === 0 ? "Cover" : `Photo ${i + 1}`}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-pond-ink">{p.alt}</span>
                      {i > 0 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => makeCover(p.id)}
                        >
                          Make cover
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove ${p.alt}`}
                        onClick={() => field.onChange(selected.filter((x) => x.id !== p.id))}
                      >
                        Remove
                      </Button>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>
        );
      }}
    />
  );
}
