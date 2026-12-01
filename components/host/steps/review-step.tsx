"use client";

import { Checkbox } from "@/components/ui";
import { ListingCard } from "@/components/listings/listing-card";
import { SEED_AMENITIES } from "@/db/seed/data";
import { getCity } from "@/lib/demo/data";
import { formatCents, formatDateRange, pluralize } from "@/lib/format";
import { dollarsToCents } from "@/lib/host/listing-form";
import { TERM_OPTIONS } from "@/lib/host/listing.schema";
import type { ListingFormValues } from "@/lib/host/listing.schema";

const ROOM_LABEL = {
  entire_place: "Entire place",
  private_room: "Private room",
  shared_room: "Shared room",
};
const GENDER_LABEL = { any: "Anyone", women_only: "Women only", men_only: "Men only" };

export function ReviewStep({
  values,
  previewSlug,
  leaseConfirmed,
  onLeaseConfirmedChange,
  leaseError,
}: {
  values: ListingFormValues;
  previewSlug: string;
  leaseConfirmed: boolean;
  onLeaseConfirmedChange: (v: boolean) => void;
  leaseError: string | null;
}) {
  const city = getCity(values.citySlug);
  const amenityLabels = values.amenities
    .map((s) => SEED_AMENITIES.find((a) => a.slug === s)?.label)
    .filter((x): x is string => Boolean(x));
  const yesNo = (v: boolean) => (v ? "Yes" : "No");

  const rows: [string, string][] = [
    ["City", city ? `${city.name}, ${city.state}` : values.citySlug],
    ["Address", `${values.addressLine1}, ${values.postalCode} (hidden until you accept a request)`],
    ["Room type", ROOM_LABEL[values.roomType]],
    [
      "Layout",
      `${pluralize(values.bedrooms, "bedroom")}, ${values.bathrooms} bath, ${pluralize(values.bedsAvailable, "bed")} available, up to ${pluralize(values.maxOccupants, "person", "people")}`,
    ],
    ["Furnished", yesNo(values.furnished)],
    [
      "Price",
      values.originalPriceDollars != null
        ? `${formatCents(dollarsToCents(values.priceDollars))}/mo, down from ${formatCents(dollarsToCents(values.originalPriceDollars))}`
        : `${formatCents(dollarsToCents(values.priceDollars))}/mo`,
    ],
    ["Deposit", formatCents(dollarsToCents(values.depositDollars))],
    ["Utilities included", yesNo(values.utilitiesIncluded)],
    [
      "Available",
      values.availableFrom && values.availableTo
        ? formatDateRange(values.availableFrom, values.availableTo)
        : "Not set",
    ],
    [
      "Terms",
      values.terms.map((t) => TERM_OPTIONS.find((o) => o.value === t)?.label ?? t).join(", "),
    ],
    ["Who can book", GENDER_LABEL[values.genderRestriction]],
    [
      "Pets / smoking / groups",
      `${yesNo(values.petsAllowed)} / ${yesNo(values.smokingAllowed)} / ${yesNo(values.allowsGroups)}`,
    ],
    ["Amenities", amenityLabels.length ? amenityLabels.join(", ") : "None listed"],
    ["House rules", values.houseRules.trim() || "None"],
    ["Photos", pluralize(values.photos.length, "photo")],
  ];

  return (
    <div className="grid gap-10 md:grid-cols-12">
      <div className="md:col-span-5">
        <p className="eyebrow">How it looks in search</p>
        <div className="mt-4">
          <ListingCard
            listing={{
              slug: previewSlug,
              title: values.title || "Untitled listing",
              neighborhood: values.neighborhood || "Neighborhood",
              citySlug: values.citySlug,
              cityName: city?.name ?? "",
              roomType: values.roomType,
              bedrooms: values.bedrooms,
              bathrooms: values.bathrooms,
              priceCents: dollarsToCents(values.priceDollars || 0),
              originalPriceCents:
                values.originalPriceDollars == null
                  ? null
                  : dollarsToCents(values.originalPriceDollars),
              availableFrom: values.availableFrom || "2027-06-01",
              availableTo: values.availableTo || "2027-08-31",
              allowsGroups: values.allowsGroups,
              photos: values.photos,
            }}
          />
        </div>
      </div>
      <div className="md:col-span-7">
        <p className="eyebrow">Everything you entered</p>
        <dl className="mt-4 divide-y divide-border border-y border-border text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
              <dt className="text-muted">{k}</dt>
              <dd className="text-pond-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6">
          <Checkbox
            label="I have my landlord's permission to sublet, or my lease allows it"
            description="Lilypad does not contact your landlord. You are responsible for your lease terms."
            checked={leaseConfirmed}
            onCheckedChange={onLeaseConfirmedChange}
          />
          {leaseError ? (
            <p role="alert" className="mt-2 text-caption text-danger">
              {leaseError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
