import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { SharedElement, ImageReveal } from "@/components/motion";
import { Tag } from "@/components/ui/tag";
import { buttonClassName } from "@/components/ui/button";
import { SEED_LISTINGS, SEED_AMENITIES, getSeedCity } from "@/db/seed/data";
import { unsplash } from "@/lib/images";
import { discountPercent, formatCents, formatDateRange } from "@/lib/format";

export function generateStaticParams() {
  return SEED_LISTINGS.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: PageProps<"/listings/[slug]">) {
  const { slug } = await params;
  const listing = SEED_LISTINGS.find((l) => l.slug === slug);
  return { title: listing?.title ?? "Listing" };
}

/**
 * Minimal listing detail rendered from seed data. Sets up the shared-element
 * transition from ListingCard. marketplace-core replaces this with the real
 * page (DB-backed, gallery, map, booking panel, messaging).
 */
export default async function ListingPage({ params }: PageProps<"/listings/[slug]">) {
  const { slug } = await params;
  const listing = SEED_LISTINGS.find((l) => l.slug === slug);
  if (!listing) notFound();

  const city = getSeedCity(listing.citySlug);
  const cover = listing.photos[0];
  const discount = discountPercent(listing.originalPriceCents, listing.priceCents);
  const amenityLabels = listing.amenities
    .map((slug) => SEED_AMENITIES.find((a) => a.slug === slug)?.label)
    .filter((x): x is string => Boolean(x));

  return (
    <>
      <Header />
      <main className="container-site py-10 md:py-14">
        <Link href="/search" className="text-sm text-pad underline-offset-4 hover:underline">
          All listings
        </Link>
        <div className="mt-6 grid gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <SharedElement name={`listing-hero-${listing.slug}`}>
              {cover ? (
                <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-moss-100">
                  <Image
                    src={unsplash(cover.id, { w: 1800 })}
                    alt={cover.alt}
                    fill
                    priority
                    sizes="(min-width: 768px) 58vw, 100vw"
                    className="object-cover"
                  />
                </div>
              ) : null}
            </SharedElement>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {listing.photos.slice(1, 4).map((p, i) => (
                <li key={p.id}>
                  <ImageReveal
                    src={unsplash(p.id, { w: 800 })}
                    alt={p.alt}
                    sizes="20vw"
                    wrapperClassName="aspect-[4/3] rounded-sm"
                    delay={0.1 + i * 0.08}
                    duration={0.9}
                  />
                </li>
              ))}
            </ul>
          </div>
          <div className="md:col-span-5">
            <p className="text-caption text-muted">
              {listing.neighborhood}, {city?.name ?? listing.citySlug}
            </p>
            <h1 className="mt-2 font-display text-display-md">{listing.title}</h1>
            <p className="mt-5 text-[1.5rem] font-medium">
              {formatCents(listing.priceCents)}
              <span className="text-base font-normal text-muted"> per month</span>
            </p>
            {listing.originalPriceCents && discount ? (
              <p className="text-sm text-muted">
                Original rent <s>{formatCents(listing.originalPriceCents)}</s>,{" "}
                <span className="text-lotus-deep">{discount}% less</span>
              </p>
            ) : null}
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-border py-5 text-sm">
              <Fact
                label="Dates"
                value={formatDateRange(listing.availableFrom, listing.availableTo)}
              />
              <Fact
                label="Beds and baths"
                value={`${listing.bedrooms} bed, ${listing.bathrooms} bath`}
              />
              <Fact label="Deposit" value={formatCents(listing.depositCents)} />
              <Fact label="Furnished" value={listing.furnished ? "Yes" : "No"} />
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              {listing.allowsGroups && listing.bedrooms >= 2 ? (
                <Tag tone="green">Group-friendly</Tag>
              ) : null}
              {listing.genderRestriction !== "any" ? (
                <Tag tone="pink">
                  {listing.genderRestriction === "women_only" ? "Women only" : "Men only"}
                </Tag>
              ) : null}
            </div>
            <p className="mt-6 leading-relaxed text-pond-ink">{listing.description}</p>
            {amenityLabels.length ? (
              <>
                <p className="eyebrow mt-8">Amenities</p>
                <ul className="mt-3 grid grid-cols-2 gap-y-1.5 text-sm">
                  {amenityLabels.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {listing.houseRules ? (
              <>
                <p className="eyebrow mt-8">House rules</p>
                <p className="mt-3 text-sm leading-relaxed text-muted">{listing.houseRules}</p>
              </>
            ) : null}
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/login" className={buttonClassName("primary", "lg")}>
                Request to book
              </Link>
              <Link href="/login" className={buttonClassName("secondary", "lg")}>
                Message host
              </Link>
            </div>
            <p className="mt-4 text-caption text-muted">
              Street address is shown after the host accepts your request. Payments are protected by
              Lilypad until move-in.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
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
