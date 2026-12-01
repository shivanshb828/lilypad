"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type { SeedCity } from "@/db/seed/data/types";
import type { ListingFilters } from "@/lib/demo/data";
import { countActiveFilters } from "@/lib/search/params";
import { cn } from "@/lib/utils";
import { DetailFilterFields, PrimaryFilterFields, type FilterPatch } from "./filter-fields";

export type FilterBarProps = {
  filters: ListingFilters;
  cities: SeedCity[];
  resultCount: number;
  onChange: (patch: FilterPatch) => void;
  onClear: () => void;
};

/**
 * Filters live in the URL. On desktop the main controls sit in a bar with an
 * expandable panel for the rest; on mobile one button opens a sheet with
 * everything.
 */
export function FilterBar({ filters, cities, resultCount, onChange, onClear }: FilterBarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const panelId = useId();
  const active = countActiveFilters(filters);

  return (
    <div className="border-b border-border bg-water">
      <div className="container-site py-3">
        {/* Desktop */}
        <div className="hidden lg:block">
          <div className="grid grid-cols-[1.1fr_1.3fr_1.2fr_1fr_auto] gap-2">
            <PrimaryFilterFields filters={filters} cities={cities} onChange={onChange} />
            <Button
              variant="secondary"
              aria-expanded={moreOpen}
              aria-controls={panelId}
              onClick={() => setMoreOpen((o) => !o)}
              className={cn(active > 0 && "border-leap-lime bg-leap-lime hover:bg-leap-lime/80")}
            >
              More filters{active ? ` (${active})` : ""}
              <ChevronDown
                strokeWidth={1.5}
                aria-hidden="true"
                className={cn(
                  "transition-transform duration-200 motion-reduce:transition-none",
                  moreOpen && "rotate-180",
                )}
              />
            </Button>
          </div>
          <div id={panelId} hidden={!moreOpen} className="mt-3 border-t border-border pt-6">
            <DetailFilterFields filters={filters} onChange={onChange} />
            <div className="mt-6 flex items-center gap-4">
              <Button size="sm" onClick={() => setMoreOpen(false)}>
                Show {resultCount} {resultCount === 1 ? "place" : "places"}
              </Button>
              {active ? (
                <Button size="sm" variant="link" onClick={onClear}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Mobile */}
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <p className="text-sm text-muted">
            {resultCount} {resultCount === 1 ? "place" : "places"}
          </p>
          <Sheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            side="bottom"
            title="Filters"
            description="Changes apply as you make them."
            trigger={
              <Button
                variant="secondary"
                size="sm"
                className={cn(active > 0 && "border-leap-lime bg-leap-lime hover:bg-leap-lime/80")}
              >
                Filters{active ? ` (${active})` : ""}
              </Button>
            }
          >
            <div className="grid gap-3 pb-4">
              <PrimaryFilterFields filters={filters} cities={cities} onChange={onChange} />
            </div>
            <DetailFilterFields filters={filters} onChange={onChange} className="mt-6" />
            <div className="sticky bottom-0 mt-8 flex items-center gap-4 border-t border-border bg-water py-4">
              <Button onClick={() => setSheetOpen(false)}>
                Show {resultCount} {resultCount === 1 ? "place" : "places"}
              </Button>
              {active ? (
                <Button variant="link" onClick={onClear}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          </Sheet>
        </div>
      </div>
    </div>
  );
}
