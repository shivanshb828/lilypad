import Link from "next/link";
import { ClipReveal } from "@/components/motion";
import { ListingCard } from "@/components/listings/listing-card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClassName } from "@/components/ui/button";
import type { ListingView } from "@/lib/demo/data";

/** Up to eight listing cards with a "See all" link, or a plain empty state. */
export function CityListings({
  listings,
  total,
  placeName,
  searchHref,
  heading,
}: {
  listings: ListingView[];
  total: number;
  placeName: string;
  searchHref: string;
  heading: string;
}) {
  return (
    <section
      className="border-t border-border bg-white py-20 md:py-24"
      aria-labelledby="listings-heading"
    >
      <div className="container-site">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">
              {total === 0
                ? "Nothing listed yet"
                : `${total} ${total === 1 ? "place" : "places"} available`}
            </p>
            <h2 id="listings-heading" className="mt-3 font-display text-display-lg">
              {heading}
            </h2>
          </div>
          {total > listings.length ? (
            <Link
              href={searchHref as "/search"}
              className="text-[15px] text-water-iris underline-offset-4 hover:underline"
            >
              See all {total} in {placeName}
            </Link>
          ) : null}
        </div>

        {listings.length === 0 ? (
          <EmptyState
            className="mt-12"
            eyebrow="No listings yet"
            title={`Nobody has listed in ${placeName} yet.`}
            body="Hosts here list from late spring. Check back then, or list your own place now."
            action={
              <Link href="/host" className={buttonClassName("primary", "md")}>
                List your place
              </Link>
            }
          />
        ) : (
          <ul
            className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4"
            data-testid="city-listings"
          >
            {listings.map((l, i) => (
              <li key={l.slug}>
                <ListingCard listing={{ ...l, cityName: l.city.name }} index={i} priority={i < 4} />
              </li>
            ))}
          </ul>
        )}

        {total > listings.length ? (
          <ClipReveal direction="up" duration={0.7} className="mt-12">
            <Link href={searchHref as "/search"} className={buttonClassName("secondary", "lg")}>
              See all {total} in {placeName}
            </Link>
          </ClipReveal>
        ) : null}
      </div>
    </section>
  );
}
