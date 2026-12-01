"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import Map, { Marker, NavigationControl, type MapRef } from "react-map-gl/maplibre";
import { cn } from "@/lib/utils";
import { MAP_STYLE, maplibregl } from "@/lib/maplibre";
import { usePrefersReducedMotion } from "@/components/motion";
import type { SeedCity } from "@/db/seed/data/types";

export type CoverageCity = Pick<SeedCity, "slug" | "name" | "state" | "lat" | "lng"> & {
  count: number;
};

/**
 * Pin per city on a keyless MapLibre map. Hover or focus a pin to see the
 * city and listing count; click goes to the city page. The list below the map
 * mirrors the pins so keyboard and screen-reader users have the same paths.
 */
export function CoverageMap({ cities, className }: { cities: CoverageCity[]; className?: string }) {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const [mapRef, setMapRef] = useState<MapRef | null>(null);

  const sorted = useMemo(
    () => [...cities].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    [cities],
  );
  const total = cities.reduce((n, c) => n + c.count, 0);

  return (
    <div className={className}>
      <div className="relative h-[60svh] min-h-[420px] overflow-hidden rounded-md border border-border bg-moss-100">
        <Map
          ref={setMapRef}
          mapLib={maplibregl}
          mapStyle={MAP_STYLE}
          initialViewState={{ longitude: -96.5, latitude: 38.6, zoom: 3.3 }}
          minZoom={2.5}
          maxZoom={12}
          attributionControl={{ compact: true }}
          style={{ width: "100%", height: "100%" }}
          aria-label="Map of cities where Lilypad has listings"
          reuseMaps
        >
          <NavigationControl position="top-right" showCompass={false} />
          {cities.map((c) => {
            const isActive = active === c.slug;
            return (
              <Marker key={c.slug} longitude={c.lng} latitude={c.lat} anchor="bottom">
                <button
                  type="button"
                  aria-label={`${c.name}, ${c.state}: ${c.count} ${c.count === 1 ? "listing" : "listings"}`}
                  onMouseEnter={() => setActive(c.slug)}
                  onMouseLeave={() => setActive((a) => (a === c.slug ? null : a))}
                  onFocus={() => setActive(c.slug)}
                  onBlur={() => setActive((a) => (a === c.slug ? null : a))}
                  onClick={() => router.push(`/cities/${c.slug}`)}
                  className={cn(
                    "group relative flex flex-col items-center focus-visible:outline-none",
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none absolute bottom-full mb-1.5 rounded-xs border border-border bg-white px-2 py-1 text-[12px] whitespace-nowrap text-pond-ink transition-opacity",
                      isActive ? "opacity-100" : "opacity-0",
                      reduced && "transition-none",
                    )}
                  >
                    {c.name}
                    <span className="text-muted">
                      {" "}
                      {c.count > 0 ? `${c.count} listings` : "Coming soon"}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "block size-3.5 rounded-full border-2 border-white transition-transform group-focus-visible:ring-2 group-focus-visible:ring-pond-moss",
                      c.count > 0 ? "bg-pond-moss" : "bg-moss-400",
                      isActive && (reduced ? "" : "scale-125"),
                      isActive && "border-pond-moss bg-leap-lime",
                    )}
                  />
                </button>
              </Marker>
            );
          })}
        </Map>
        <div className="pointer-events-none absolute top-4 left-4 rounded-xs border border-border bg-white/95 px-3 py-2 text-caption text-pond-ink">
          <span className="font-medium">{cities.length} cities</span>
          <span className="text-muted">, {total} listings</span>
        </div>
      </div>

      <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Cities">
        {sorted.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/cities/${c.slug}`}
              onMouseEnter={() => {
                setActive(c.slug);
                mapRef?.flyTo({ center: [c.lng, c.lat], zoom: 5, duration: reduced ? 0 : 600 });
              }}
              onMouseLeave={() => setActive(null)}
              className="text-pond-ink underline-offset-4 hover:underline"
            >
              {c.name}
              <span className="text-muted"> {c.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
