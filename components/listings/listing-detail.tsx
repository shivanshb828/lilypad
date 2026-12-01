"use client";

import Link from "next/link";
import { useMemo } from "react";
import { format } from "date-fns";
import { ListingMap } from "@/components/map/listing-map";
import { Avatar } from "@/components/ui/avatar";
import { Tag } from "@/components/ui/tag";
import { searchListings, type ListingView } from "@/lib/demo/data";
import { useDemoHydrated, useDemoStore } from "@/lib/demo/store";
import { formatCents, formatDateRange } from "@/lib/format";
import { hashString, maskedPoint } from "@/lib/search/geo";
import { ROOM_TYPE_LABELS } from "@/lib/search/params";
import { BookingPanel } from "./booking-panel";
import { ListingCard } from "./listing-card";
import { ListingGallery } from "./listing-gallery";
import { ReportListing } from "./report-listing";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Deterministic "member since" for a seed host; no join date in the seed. */
export function memberSince(username: string): string {
  const h = hashString(username);
  const year = 2024 + (h % 3);
  const month = MONTHS[(h >>> 4) % 12] ?? "January";
  return `${month} ${year}`;
}

function termLabel(term: string) {
  const [season, year] = term.split("_");
  if (!season) return term;
  return `${season.charAt(0).toUpperCase()}${season.slice(1)} ${year ?? ""}`.trim();
}

function toDate(iso: string) {
  return new Date(`${iso}T00:00:00`);
}

/**
 * Full listing page body. Client so the booking panel can read the demo
 * session and saved list; the listing itself arrives as a prop.
 */
export function ListingDetail({ listing }: { listing: ListingView }) {
  const hydrated = useDemoHydrated();
  const { session } = useDemoStore();
  const host = listing.host;
  const masked = useMemo(
    () => maskedPoint(listing.slug, listing.lat, listing.lng),
    [listing.slug, listing.lat, listing.lng],
  );
  const similar = useMemo(
    () =>
      searchListings({ city: listing.citySlug })
        .filter((l) => l.slug !== listing.slug)
        .slice(0, 3),
    [listing.citySlug, listing.slug],
  );
  const baths = Number.isInteger(listing.bathrooms)
    ? listing.bathrooms
    : listing.bathrooms.toFixed(1);

  return (
    <div className="container-site py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link href="/search" className="text-water-iris underline-offset-4 hover:underline">
              All listings
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/search?city=${listing.citySlug}`}
              className="text-water-iris underline-offset-4 hover:underline"
            >
              {listing.city.name}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{listing.neighborhood}</li>
        </ol>
      </nav>

      <div className="mt-6">
        <ListingGallery slug={listing.slug} photos={listing.photos} />
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-caption text-muted">
            {listing.neighborhood}, {listing.city.name}, {listing.city.state}
          </p>
          <h1 className="mt-2 font-display text-display-md">{listing.title}</h1>
          <p className="mt-4 text-[1.25rem] font-medium text-pond-ink">
            {formatCents(listing.priceCents)}
            <span className="text-base font-normal text-muted"> per month</span>
            {listing.originalPriceCents && listing.discount ? (
              <span className="ml-3 text-base font-normal text-muted">
                Original rent <s>{formatCents(listing.originalPriceCents)}</s>,{" "}
                <span className="text-lotus-deep">{listing.discount}% less</span>
              </span>
            ) : null}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border py-5 text-sm sm:grid-cols-3">
            <Fact
              label="Dates"
              value={formatDateRange(listing.availableFrom, listing.availableTo)}
            />
            <Fact label="Beds and baths" value={`${listing.bedrooms} bed, ${baths} bath`} />
            <Fact label="Room type" value={ROOM_TYPE_LABELS[listing.roomType]} />
            <Fact label="Deposit" value={formatCents(listing.depositCents)} />
            <Fact label="Furnished" value={listing.furnished ? "Yes" : "No"} />
            <Fact
              label="Utilities"
              value={listing.utilitiesIncluded ? "Included" : "Not included"}
            />
            <Fact
              label="Sleeps"
              value={`${listing.maxOccupants} ${listing.maxOccupants === 1 ? "person" : "people"}`}
            />
            <Fact label="Pets" value={listing.petsAllowed ? "Allowed" : "No pets"} />
            <Fact label="Smoking" value={listing.smokingAllowed ? "Allowed" : "No smoking"} />
          </dl>

          <div className="mt-4 flex flex-wrap gap-2">
            {listing.allowsGroups && listing.bedrooms >= 2 ? (
              <Tag tone="green">Group-friendly</Tag>
            ) : null}
            {listing.genderRestriction !== "any" ? (
              <Tag tone="pink">
                {listing.genderRestriction === "women_only" ? "Women only" : "Men only"}
              </Tag>
            ) : null}
            {listing.terms.map((t) => (
              <Tag key={t}>{termLabel(t)}</Tag>
            ))}
          </div>

          {host ? (
            <section
              aria-labelledby="host-heading"
              className="mt-10 flex gap-4 border-b border-border pb-8"
            >
              <Avatar name={host.fullName} size="lg" />
              <div className="min-w-0">
                <h2 id="host-heading" className="font-display text-display-sm">
                  Hosted by {host.fullName.split(" ")[0]}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {listing.hostUniversityName ? `${listing.hostUniversityName} student. ` : ""}
                  Member since {memberSince(host.username)}.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {host.isEduVerified ? <Tag tone="green">Verified student</Tag> : null}
                  {host.isInternVerified ? <Tag tone="green">Verified intern</Tag> : null}
                </div>
                {host.bio ? (
                  <p className="mt-3 text-sm leading-relaxed text-pond-ink">{host.bio}</p>
                ) : null}
              </div>
            </section>
          ) : null}

          <section aria-labelledby="about-heading" className="mt-8">
            <h2 id="about-heading" className="eyebrow">
              About this place
            </h2>
            <p className="mt-3 leading-relaxed text-pond-ink">{listing.description}</p>
          </section>

          {listing.amenityLabels.length ? (
            <section aria-labelledby="amenities-heading" className="mt-8">
              <h2 id="amenities-heading" className="eyebrow">
                Amenities
              </h2>
              <ul className="mt-3 grid grid-cols-2 gap-y-1.5 text-sm sm:grid-cols-3">
                {listing.amenityLabels.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {listing.houseRules ? (
            <section aria-labelledby="rules-heading" className="mt-8">
              <h2 id="rules-heading" className="eyebrow">
                House rules
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-pond-ink">{listing.houseRules}</p>
            </section>
          ) : null}

          <section aria-labelledby="dates-heading" className="mt-8">
            <h2 id="dates-heading" className="eyebrow">
              Dates and availability
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-pond-ink">
              Available from {format(toDate(listing.availableFrom), "EEEE, MMMM d, yyyy")} to{" "}
              {format(toDate(listing.availableTo), "EEEE, MMMM d, yyyy")}. {listing.bedsAvailable}{" "}
              {listing.bedsAvailable === 1 ? "bed" : "beds"} available for up to{" "}
              {listing.maxOccupants} {listing.maxOccupants === 1 ? "person" : "people"}. Shorter
              stays inside that window are fine; the last month is prorated by the day.
            </p>
          </section>

          <section aria-labelledby="location-heading" className="mt-8">
            <h2 id="location-heading" className="eyebrow">
              Location
            </h2>
            <p className="mt-3 text-sm text-pond-ink">
              {listing.neighborhood}, {listing.city.name}. Exact address shown after the host
              accepts your request.
            </p>
            <ListingMap
              pins={[
                {
                  slug: listing.slug,
                  lat: masked.lat,
                  lng: masked.lng,
                  priceCents: listing.priceCents,
                  citySlug: listing.citySlug,
                },
              ]}
              center={{ lat: masked.lat, lng: masked.lng, zoom: 14 }}
              masked
              ariaLabel={`Map of ${listing.neighborhood}. The shaded circle covers the area around the home; the exact address is shown after the host accepts.`}
              className="mt-4 h-72 rounded-sm border border-border"
            />
          </section>

          <div className="mt-8 flex items-center gap-6 border-t border-border pt-6 text-sm">
            <ReportListing title={listing.title} />
            <Link href="/safety" className="text-muted underline-offset-4 hover:underline">
              How Lilypad protects your payment
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24" aria-busy={!hydrated}>
            <BookingPanel listing={listing} session={hydrated ? session : null} />
          </div>
        </div>
      </div>

      {similar.length ? (
        <section aria-labelledby="similar-heading" className="mt-20 border-t border-border pt-12">
          <h2 id="similar-heading" className="font-display text-display-sm">
            More in {listing.city.name}
          </h2>
          <ul className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((l, i) => (
              <li key={l.slug}>
                <ListingCard listing={{ ...l, cityName: l.city.name }} index={i} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-caption text-muted">{label}</dt>
      <dd className="mt-0.5 text-pond-ink">{value}</dd>
    </div>
  );
}
