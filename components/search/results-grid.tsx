"use client";

import { ListingCard } from "@/components/listings/listing-card";
import type { ListingView } from "@/lib/demo/data";
import { cn } from "@/lib/utils";

export type ResultsGridProps = {
  results: ListingView[];
  highlightedSlug: string | null;
  onHover: (slug: string | null) => void;
};

export function resultDomId(slug: string) {
  return `result-${slug}`;
}

/**
 * Two-column card grid. Hovering or focusing a card highlights its map pin;
 * a pin click highlights the card. Only background changes, so nothing shifts.
 */
export function ResultsGrid({ results, highlightedSlug, onHover }: ResultsGridProps) {
  return (
    <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2" data-testid="results-grid">
      {results.map((l, i) => (
        <li
          key={l.slug}
          id={resultDomId(l.slug)}
          data-slug={l.slug}
          onMouseEnter={() => onHover(l.slug)}
          onMouseLeave={() => onHover(null)}
          onFocus={() => onHover(l.slug)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onHover(null);
          }}
          className={cn(
            "-m-3 scroll-mt-28 rounded-md p-3",
            highlightedSlug === l.slug && "bg-pad-mist",
          )}
        >
          <ListingCard listing={{ ...l, cityName: l.city.name }} index={i} priority={i < 2} />
        </li>
      ))}
    </ul>
  );
}
