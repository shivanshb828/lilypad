"use client";

import Link from "next/link";
import { useMemo } from "react";
import { RequireSession } from "@/components/demo/require-session";
import { buttonClassName } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getListing, type ListingView } from "@/lib/demo/data";
import { useDemoStore } from "@/lib/demo/store";
import { ListingCard } from "./listing-card";

export function SavedListings() {
  return <RequireSession next="/saved">{() => <SavedInner />}</RequireSession>;
}

function SavedInner() {
  const { savedSlugs, createdListings } = useDemoStore();
  const listings = useMemo(
    () =>
      [...savedSlugs]
        .reverse()
        .map((s) => getListing(s, createdListings))
        .filter((l): l is ListingView => Boolean(l)),
    [savedSlugs, createdListings],
  );

  return (
    <div className="container-site py-10 md:py-14">
      <p className="eyebrow">Saved</p>
      <h1 className="mt-3 font-display text-display-md">
        {listings.length === 0
          ? "Nothing saved yet."
          : `${listings.length} ${listings.length === 1 ? "place" : "places"} you saved.`}
      </h1>
      {listings.length === 0 ? (
        <EmptyState
          className="mt-10"
          title="Your shortlist is empty."
          body="Open any listing and choose Save to keep it here for comparing later."
          action={
            <Link href="/search" className={buttonClassName("primary", "md")}>
              Find a place
            </Link>
          }
        />
      ) : (
        <ul
          className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
          data-testid="saved-grid"
        >
          {listings.map((l, i) => (
            <li key={l.slug}>
              <ListingCard listing={{ ...l, cityName: l.city.name }} index={i} priority={i < 3} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
