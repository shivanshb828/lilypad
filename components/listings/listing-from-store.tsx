"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClassName } from "@/components/ui/button";
import { getListing } from "@/lib/demo/data";
import { useDemoHydrated, useDemoStore } from "@/lib/demo/store";
import { ListingDetail } from "./listing-detail";

/**
 * Listings created in this browser are not in the seed, so the server cannot
 * render them. Resolve the slug against the browser store on the client.
 */
export function ListingFromStore({ slug }: { slug: string }) {
  const hydrated = useDemoHydrated();
  const { createdListings } = useDemoStore();
  if (!hydrated) return <div className="min-h-[60svh]" aria-busy="true" />;

  const listing = getListing(slug, createdListings);
  if (!listing) {
    return (
      <div className="container-site py-24">
        <EmptyState
          eyebrow="Not found"
          title="This listing is not here."
          body="It may have been removed, or the link is wrong. Every active listing is on the search page."
          action={
            <Link href="/search" className={buttonClassName("primary", "md")}>
              Browse listings
            </Link>
          }
        />
      </div>
    );
  }
  return <ListingDetail listing={listing} />;
}
