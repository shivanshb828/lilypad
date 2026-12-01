import Link from "next/link";
import { ClipReveal, LineReveal } from "@/components/motion";
import { ListingCard } from "@/components/listings/listing-card";
import { FEATURED_LISTINGS, getSeedCity } from "@/db/seed/data";

export function FeaturedListings() {
  return (
    <section
      className="border-t border-border bg-white py-24 md:py-32"
      aria-labelledby="featured-heading"
    >
      <div className="container-site">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Featured this summer</p>
            <LineReveal
              as="h2"
              lines={["Places you can book today."]}
              className="mt-3 font-display text-display-lg"
            />
            <h2 id="featured-heading" className="sr-only">
              Featured listings
            </h2>
          </div>
          <ClipReveal direction="left" duration={0.7}>
            <Link
              href="/search?city=los-angeles"
              className="text-[15px] text-pad underline-offset-4 hover:underline"
            >
              See all listings in Westwood
            </Link>
          </ClipReveal>
        </div>

        <ul
          className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
          data-testid="featured-grid"
        >
          {FEATURED_LISTINGS.map((l, i) => (
            <li key={l.slug}>
              <ListingCard
                listing={{ ...l, cityName: getSeedCity(l.citySlug)?.name ?? l.citySlug }}
                index={i}
                priority={i < 3}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
