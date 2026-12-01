"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import { useCallback, useMemo, useState } from "react";
import { ListingMap } from "@/components/map/listing-map";
import { usePrefersReducedMotion } from "@/components/motion";
import { Button, buttonClassName } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getCity, launchCities, searchListings, type ListingFilters } from "@/lib/demo/data";
import { useDemoHydrated, useDemoStore } from "@/lib/demo/store";
import { countInBounds, maskedPoint, type Bounds, type MapPin } from "@/lib/search/geo";
import { countActiveFilters, parseSearchParams, searchHref } from "@/lib/search/params";
import { cn } from "@/lib/utils";
import { FilterBar } from "./filter-bar";
import { ResultsGrid, resultDomId } from "./results-grid";
import type { FilterPatch } from "./filter-fields";
import { useIsDesktop } from "./use-is-desktop";

const US_CENTER = { lat: 37.5, lng: -105, zoom: 3.4 };

/**
 * /search body. Reads filters from the URL, applies them to seed data plus
 * any listings created in this browser, and keeps the list and map in sync.
 */
export function SearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduced = usePrefersReducedMotion();
  const { createdListings } = useDemoStore();
  const hydrated = useDemoHydrated();
  const isDesktop = useIsDesktop();
  const cities = useMemo(() => launchCities(), []);

  const filters = useMemo(() => parseSearchParams(searchParams.toString()), [searchParams]);
  const extra = useMemo(
    () => createdListings.filter((l) => l.status === "active"),
    [createdListings],
  );
  const results = useMemo(() => searchListings(filters, extra), [filters, extra]);

  const pins = useMemo<MapPin[]>(
    () =>
      results.map((l) => ({
        slug: l.slug,
        ...maskedPoint(l.slug, l.lat, l.lng),
        priceCents: l.priceCents,
        citySlug: l.citySlug,
      })),
    [results],
  );
  const titles = useMemo(
    () => Object.fromEntries(results.map((l) => [l.slug, l.title])),
    [results],
  );

  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const highlighted = hovered ?? selected;
  const inView = countInBounds(pins, bounds);
  const active = countActiveFilters(filters);
  const city = filters.city ? getCity(filters.city) : undefined;

  const navigate = useCallback(
    (next: ListingFilters) => {
      router.push(searchHref(next) as Route, { scroll: false });
    },
    [router],
  );

  const onChange = useCallback(
    (patch: FilterPatch) => {
      const next: ListingFilters = { ...filters };
      for (const [k, v] of Object.entries(patch) as [keyof ListingFilters, unknown][]) {
        if (v === undefined || v === false) delete next[k];
        else (next as Record<string, unknown>)[k] = v;
      }
      navigate(next);
    },
    [filters, navigate],
  );

  const onClear = useCallback(() => {
    navigate(filters.city ? { city: filters.city } : {});
  }, [filters.city, navigate]);

  const onViewChange = useCallback((b: Bounds) => setBounds(b), []);

  const onPinSelect = useCallback(
    (slug: string) => {
      setSelected(slug);
      setMobileView("list");
      requestAnimationFrame(() => {
        document
          .getElementById(resultDomId(slug))
          ?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
      });
    },
    [reduced],
  );

  const center = city ? { lat: city.lat, lng: city.lng, zoom: city.zoom } : US_CENTER;

  const heading = city
    ? `${results.length} ${results.length === 1 ? "place" : "places"} in ${
        city.neighborhood ? `${city.neighborhood}, ` : ""
      }${city.name}`
    : `${results.length} ${results.length === 1 ? "place" : "places"} across ${cities.length} cities`;

  const map = (
    <ListingMap
      pins={pins}
      titles={titles}
      highlightedSlug={highlighted}
      onPinSelect={onPinSelect}
      onPinHover={setHovered}
      onViewChange={onViewChange}
      center={center}
      fitToPins
      cluster
      ariaLabel="Map of listings. Each pin is a monthly price; select one to jump to its card."
      className="h-full w-full"
    />
  );

  return (
    <>
      <FilterBar
        filters={filters}
        cities={cities}
        resultCount={results.length}
        onChange={onChange}
        onClear={onClear}
      />

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,44%)]">
        <section
          aria-labelledby="results-heading"
          aria-busy={!hydrated}
          className={cn("container-site py-8 lg:pr-8", mobileView === "map" && "hidden lg:block")}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h1 id="results-heading" className="font-display text-display-sm">
              {heading}
            </h1>
            <p className="text-sm text-muted" aria-live="polite" data-testid="in-view-count">
              {inView} {inView === 1 ? "listing" : "listings"} in view
            </p>
          </div>
          <div className="mt-2 flex items-center gap-4 text-sm">
            {active || filters.city ? (
              <Link
                href={"/search" as Route}
                className="text-water-iris underline-offset-4 hover:underline"
                onClick={(e) => {
                  e.preventDefault();
                  navigate({});
                }}
              >
                Clear filters
              </Link>
            ) : null}
            <p className="text-muted">
              Pins are placed near each home, not on it. The street address is shared after the host
              accepts.
            </p>
          </div>

          {results.length === 0 ? (
            <EmptyState
              className="mt-10"
              eyebrow="No matches"
              title="Nothing fits these filters yet."
              body="Try widening the dates or price, or clear the filters to see every place in this city."
              action={
                <Button variant="secondary" onClick={onClear}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="mt-8">
              <ResultsGrid results={results} highlightedSlug={highlighted} onHover={setHovered} />
            </div>
          )}
        </section>

        <aside className="hidden lg:sticky lg:top-20 lg:block lg:h-[calc(100svh-5rem)] lg:border-l lg:border-border">
          {isDesktop ? map : null}
        </aside>
      </div>

      {/* Mobile map view */}
      {!isDesktop && mobileView === "map" ? (
        <div className="fixed inset-x-0 top-16 bottom-0 z-20 lg:hidden" data-testid="mobile-map">
          {map}
        </div>
      ) : null}
      <div className="fixed inset-x-0 bottom-6 z-30 flex justify-center lg:hidden">
        <Button
          size="md"
          onClick={() => setMobileView((v) => (v === "list" ? "map" : "list"))}
          aria-pressed={mobileView === "map"}
          className={buttonClassName(
            "primary",
            "md",
            "shadow-[0_8px_24px_-12px_rgba(20,36,27,0.5)]",
          )}
        >
          {mobileView === "list" ? "Show map" : "Show list"}
        </Button>
      </div>
    </>
  );
}
