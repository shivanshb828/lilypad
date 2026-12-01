"use client";

import Map, {
  Marker,
  NavigationControl,
  type MapRef,
  type ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/motion";
import { formatCents } from "@/lib/format";
import { MAP_STYLE } from "@/lib/maplibre";
import { cn } from "@/lib/utils";
import {
  boundsFor,
  clusterPins,
  type Bounds,
  type MapCluster,
  type MapPin,
} from "@/lib/search/geo";
import { MapErrorBoundary } from "./map-error-boundary";

export type ListingMapProps = {
  /** Pins with already-masked coordinates. */
  pins: MapPin[];
  /** Readable titles for pin labels, keyed by slug. */
  titles?: Record<string, string>;
  highlightedSlug?: string | null;
  onPinSelect?: (slug: string) => void;
  onPinHover?: (slug: string | null) => void;
  /** Fires after load and after every pan or zoom with the visible bounds. */
  onViewChange?: (bounds: Bounds, zoom: number) => void;
  /** Starting view when not fitting to pins. */
  center: { lat: number; lng: number; zoom: number };
  /** Refit the viewport whenever the set of pins changes. */
  fitToPins?: boolean;
  /** Group dense cities into count pins below zoom 13. */
  cluster?: boolean;
  /** Listing detail: draw a soft circle instead of a pin, since the address is masked. */
  masked?: boolean;
  interactive?: boolean;
  ariaLabel: string;
  className?: string;
};

export function ListingMap(props: ListingMapProps) {
  return (
    <div
      role="region"
      aria-label={props.ariaLabel}
      className={cn("relative isolate overflow-hidden bg-moss-100", props.className)}
    >
      <MapErrorBoundary>
        <MapInner {...props} />
      </MapErrorBoundary>
    </div>
  );
}

function MapInner({
  pins,
  titles,
  highlightedSlug,
  onPinSelect,
  onPinHover,
  onViewChange,
  center,
  fitToPins = false,
  cluster = false,
  masked = false,
  interactive = true,
}: ListingMapProps) {
  const mapRef = useRef<MapRef>(null);
  const reduced = usePrefersReducedMotion();
  const [loaded, setLoaded] = useState(false);
  const [zoom, setZoom] = useState(center.zoom);

  const features = useMemo(
    () => (cluster ? clusterPins(pins, zoom) : pins.map((pin) => ({ type: "pin" as const, pin }))),
    [pins, zoom, cluster],
  );

  const report = useCallback(() => {
    const map = mapRef.current;
    if (!map || !onViewChange) return;
    const b = map.getBounds();
    onViewChange(
      { north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() },
      map.getZoom(),
    );
  }, [onViewChange]);

  const pinKey = pins.map((p) => p.slug).join("|");
  useEffect(() => {
    if (!loaded || !fitToPins) return;
    const map = mapRef.current;
    const b = boundsFor(pins);
    if (!map || !b) return;
    map.fitBounds(
      [
        [b.west, b.south],
        [b.east, b.north],
      ],
      { padding: 56, maxZoom: 14.5, duration: reduced ? 0 : 600 },
    );
    // pinKey is the stable identity of `pins`; refit only when the set changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinKey, loaded, fitToPins, reduced]);

  function onMoveEnd(e: ViewStateChangeEvent) {
    setZoom(e.viewState.zoom);
    report();
  }

  function zoomInto(c: MapCluster) {
    const map = mapRef.current;
    if (!map) return;
    const target = { center: [c.lng, c.lat] as [number, number], zoom: 14 };
    if (reduced) map.jumpTo(target);
    else map.easeTo({ ...target, duration: 500 });
  }

  return (
    <Map
      ref={mapRef}
      mapStyle={MAP_STYLE}
      initialViewState={{ longitude: center.lng, latitude: center.lat, zoom: center.zoom }}
      style={{ width: "100%", height: "100%" }}
      attributionControl={{ compact: true }}
      interactive={interactive}
      cooperativeGestures={interactive}
      onLoad={() => {
        setLoaded(true);
        report();
      }}
      onMoveEnd={onMoveEnd}
      onError={(e) => console.warn("[map]", e.error?.message)}
    >
      {interactive ? <NavigationControl position="top-right" showCompass={false} /> : null}
      {masked
        ? pins.map((p) => (
            <Marker key={p.slug} longitude={p.lng} latitude={p.lat} anchor="center">
              <div
                aria-hidden="true"
                className="size-28 rounded-full border border-pad bg-pad/20"
                data-testid="masked-area"
              />
            </Marker>
          ))
        : features.map((f) =>
            f.type === "pin" ? (
              <Marker key={f.pin.slug} longitude={f.pin.lng} latitude={f.pin.lat} anchor="bottom">
                <button
                  type="button"
                  data-testid="map-pin"
                  data-slug={f.pin.slug}
                  aria-label={`${formatCents(f.pin.priceCents)} per month${
                    titles?.[f.pin.slug] ? `, ${titles[f.pin.slug]}` : ""
                  }`}
                  aria-pressed={highlightedSlug === f.pin.slug}
                  onClick={(e) => {
                    e.stopPropagation();
                    onPinSelect?.(f.pin.slug);
                  }}
                  onMouseEnter={() => onPinHover?.(f.pin.slug)}
                  onMouseLeave={() => onPinHover?.(null)}
                  onFocus={() => onPinHover?.(f.pin.slug)}
                  onBlur={() => onPinHover?.(null)}
                  className={cn(
                    "rounded-sm border px-2 py-1 text-[13px] leading-none font-medium tabular-nums transition-transform duration-150 ease-out-soft hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pad motion-reduce:transition-none",
                    highlightedSlug === f.pin.slug
                      ? "z-10 scale-105 border-pond-ink/40 bg-leap-lime text-pond-ink"
                      : "border-white/70 bg-pad-deep text-white",
                  )}
                >
                  {formatCents(f.pin.priceCents)}
                </button>
              </Marker>
            ) : (
              <Marker
                key={f.cluster.key}
                longitude={f.cluster.lng}
                latitude={f.cluster.lat}
                anchor="center"
              >
                <button
                  type="button"
                  data-testid="map-cluster"
                  aria-label={`${f.cluster.count} listings from ${formatCents(f.cluster.fromCents)} per month. Zoom in to see each one.`}
                  onClick={(e) => {
                    e.stopPropagation();
                    zoomInto(f.cluster);
                  }}
                  className="rounded-sm border border-white/70 bg-pond-ink px-2.5 py-1.5 text-[13px] leading-none font-medium text-white tabular-nums transition-transform duration-150 ease-out-soft hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pad motion-reduce:transition-none"
                >
                  {f.cluster.count} &middot; from {formatCents(f.cluster.fromCents)}
                </button>
              </Marker>
            ),
          )}
    </Map>
  );
}
