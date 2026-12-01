import Link from "next/link";
import { ImageReveal, SharedElement } from "@/components/motion";
import { Tag } from "@/components/ui/tag";
import { unsplash } from "@/lib/images";
import { discountPercent, formatCents, formatDateRange } from "@/lib/format";
import type { SeedListing } from "@/db/seed/data/types";
import { STAGGER } from "@/lib/motion/constants";

const ROOM_LABEL: Record<SeedListing["roomType"], string> = {
  entire_place: "Entire place",
  private_room: "Private room",
  shared_room: "Shared room",
};

export type ListingCardProps = {
  listing: Pick<
    SeedListing,
    | "slug"
    | "title"
    | "neighborhood"
    | "citySlug"
    | "roomType"
    | "bedrooms"
    | "bathrooms"
    | "priceCents"
    | "originalPriceCents"
    | "availableFrom"
    | "availableTo"
    | "allowsGroups"
    | "photos"
  > & { cityName: string };
  /** Position in a grid, used to stagger the reveal. */
  index?: number;
  priority?: boolean;
};

/**
 * Listing summary for grids. Photo reveals with a clip-path; the photo is a
 * shared element with the listing detail hero.
 */
export function ListingCard({ listing, index = 0, priority = false }: ListingCardProps) {
  const cover = listing.photos[0];
  const discount = discountPercent(listing.originalPriceCents, listing.priceCents);
  const baths = Number.isInteger(listing.bathrooms)
    ? listing.bathrooms
    : listing.bathrooms.toFixed(1);

  return (
    <article className="group flex flex-col">
      <Link
        href={`/listings/${listing.slug}`}
        className="block rounded-sm focus-visible:outline-2 focus-visible:outline-pad"
      >
        <SharedElement name={`listing-hero-${listing.slug}`}>
          {cover ? (
            <ImageReveal
              src={unsplash(cover.id, { w: 1200 })}
              alt={cover.alt}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              wrapperClassName="aspect-[4/3] rounded-sm"
              delay={(index % 3) * STAGGER.cards}
              priority={priority}
              className="transition-transform duration-700 ease-out-soft group-hover:scale-[1.03] motion-reduce:transition-none"
            />
          ) : (
            <div className="aspect-[4/3] rounded-sm bg-moss-100" />
          )}
        </SharedElement>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-caption text-muted">
              {listing.neighborhood}, {listing.cityName}
            </p>
            <h3 className="mt-1 line-clamp-2 font-display text-[1.25rem] leading-snug text-pond-ink group-hover:underline group-hover:decoration-pad/60 group-hover:underline-offset-4">
              {listing.title}
            </h3>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[1.05rem] font-medium text-pond-ink">
              {formatCents(listing.priceCents)}
              <span className="text-caption font-normal text-muted">/mo</span>
            </p>
            {listing.originalPriceCents && discount ? (
              <p className="text-caption text-muted">
                <s>{formatCents(listing.originalPriceCents)}</s>
                <span className="ml-1.5 text-lotus-deep">{discount}% less</span>
              </p>
            ) : null}
          </div>
        </div>
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span>
          {listing.bedrooms} bed, {baths} bath
        </span>
        <span aria-hidden="true" className="text-moss-300">
          |
        </span>
        <span>{ROOM_LABEL[listing.roomType]}</span>
        <span aria-hidden="true" className="text-moss-300">
          |
        </span>
        <span>{formatDateRange(listing.availableFrom, listing.availableTo)}</span>
        {listing.allowsGroups && listing.bedrooms >= 2 ? (
          <Tag tone="green" className="ml-auto">
            Group-friendly
          </Tag>
        ) : null}
      </div>
    </article>
  );
}
