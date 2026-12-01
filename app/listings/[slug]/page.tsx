import { Suspense, ViewTransition } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { ListingDetail } from "@/components/listings/listing-detail";
import { ListingFromStore } from "@/components/listings/listing-from-store";
import { SEED_LISTINGS } from "@/db/seed/data";
import { getListing } from "@/lib/demo/data";

export function generateStaticParams() {
  return SEED_LISTINGS.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: PageProps<"/listings/[slug]">) {
  const { slug } = await params;
  const listing = getListing(slug);
  return {
    title: listing?.title ?? "Listing",
    description: listing
      ? `${listing.neighborhood}, ${listing.city.name}. ${listing.bedrooms} bed, ${listing.bathrooms} bath, available ${listing.availableFrom} to ${listing.availableTo}.`
      : undefined,
  };
}

/**
 * Seed listings render on the server from `getListing`. Any other slug is a
 * listing created in this browser, resolved on the client from the store.
 */
export default function ListingPage({ params }: PageProps<"/listings/[slug]">) {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        <ViewTransition default="none">
          <Suspense fallback={<div className="min-h-[60svh]" aria-busy="true" />}>
            <ListingRoute params={params} />
          </Suspense>
        </ViewTransition>
      </main>
      <Footer />
    </>
  );
}

/** Params are runtime data for non-seed slugs, so they are read inside Suspense. */
async function ListingRoute({ params }: { params: PageProps<"/listings/[slug]">["params"] }) {
  const { slug } = await params;
  const listing = getListing(slug);
  return listing ? <ListingDetail listing={listing} /> : <ListingFromStore slug={slug} />;
}
