"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Checkbox } from "@/components/ui/checkbox";
import { DateRangePicker, type DateRange } from "@/components/ui/date-range-picker";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SEED_AMENITIES } from "@/db/seed/data";
import type { GenderRestriction, RoomType, SeedCity } from "@/db/seed/data/types";
import type { ListingFilters } from "@/lib/demo/data";
import {
  GENDER_LABELS,
  GENDER_RESTRICTIONS,
  ROOM_TYPES,
  ROOM_TYPE_LABELS,
  SORT_KEYS,
  SORT_LABELS,
} from "@/lib/search/params";
import { cn } from "@/lib/utils";

export const ALL_CITIES = "all";

export type FilterPatch = Partial<ListingFilters>;

export type FilterFieldsProps = {
  filters: ListingFilters;
  cities: SeedCity[];
  onChange: (patch: FilterPatch) => void;
};

function toDate(iso: string | undefined) {
  return iso ? new Date(`${iso}T00:00:00`) : undefined;
}

function dollarsFromCents(cents: number | undefined) {
  return cents === undefined ? "" : String(Math.round(cents / 100));
}

/** Dollar input that writes cents to the URL on blur or Enter, not on every keystroke. */
function PriceInput({
  label,
  value,
  placeholder,
  onCommit,
}: {
  label: string;
  value: number | undefined;
  placeholder: string;
  onCommit: (cents: number | undefined) => void;
}) {
  const [draft, setDraft] = useState(dollarsFromCents(value));
  // Re-sync the draft when the URL value changes (back button, Clear filters).
  const [syncedValue, setSyncedValue] = useState(value);
  if (syncedValue !== value) {
    setSyncedValue(value);
    setDraft(dollarsFromCents(value));
  }

  function commit() {
    const n = Number.parseInt(draft, 10);
    const next = Number.isFinite(n) && n > 0 ? n * 100 : undefined;
    if (next !== value) onCommit(next);
  }

  return (
    <Input
      aria-label={label}
      inputMode="numeric"
      pattern="[0-9]*"
      placeholder={placeholder}
      value={draft}
      onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, ""))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}
      className="w-full"
    />
  );
}

/** City, dates, price, and sort. Shown inline on desktop and inside the sheet on mobile. */
export function PrimaryFilterFields({ filters, cities, onChange }: FilterFieldsProps) {
  const cityOptions = [
    { value: ALL_CITIES, label: "All cities" },
    ...cities.map((c) => ({
      value: c.slug,
      label: c.neighborhood ? `${c.neighborhood}, ${c.name}` : c.name,
    })),
  ];
  const range: DateRange | undefined = filters.from
    ? { from: toDate(filters.from), to: toDate(filters.to) }
    : undefined;

  return (
    <>
      <Select
        aria-label="City"
        options={cityOptions}
        value={filters.city ?? ALL_CITIES}
        onValueChange={(v) => onChange({ city: v === ALL_CITIES ? undefined : v })}
      />
      <DateRangePicker
        aria-label="Dates"
        placeholder="Move in to move out"
        value={range}
        onChange={(r) =>
          onChange({
            from: r?.from ? format(r.from, "yyyy-MM-dd") : undefined,
            to: r?.to ? format(r.to, "yyyy-MM-dd") : undefined,
          })
        }
      />
      <div className="grid grid-cols-2 gap-2">
        <PriceInput
          label="Minimum monthly price in dollars"
          placeholder="Min $"
          value={filters.minPrice}
          onCommit={(minPrice) => onChange({ minPrice })}
        />
        <PriceInput
          label="Maximum monthly price in dollars"
          placeholder="Max $"
          value={filters.maxPrice}
          onCommit={(maxPrice) => onChange({ maxPrice })}
        />
      </div>
      <Select
        aria-label="Sort results"
        options={SORT_KEYS.map((k) => ({ value: k, label: SORT_LABELS[k] }))}
        value={filters.sort ?? "recommended"}
        onValueChange={(v) => onChange({ sort: v as ListingFilters["sort"] })}
      />
    </>
  );
}

const BEDROOM_OPTIONS = [
  { value: "0", label: "Any bedrooms" },
  { value: "1", label: "1 or more" },
  { value: "2", label: "2 or more" },
  { value: "3", label: "3 or more" },
  { value: "4", label: "4 or more" },
];

/** Room type, bedrooms, groups, gender restriction, amenities. */
export function DetailFilterFields({
  filters,
  onChange,
  className,
}: Omit<FilterFieldsProps, "cities"> & { className?: string }) {
  const rooms = filters.roomType ?? [];
  const amenities = filters.amenities ?? [];

  function toggleRoom(type: RoomType, on: boolean) {
    const next = on ? [...rooms, type] : rooms.filter((r) => r !== type);
    onChange({ roomType: next.length ? next : undefined });
  }

  function toggleAmenity(slug: string, on: boolean) {
    const next = on ? [...amenities, slug] : amenities.filter((a) => a !== slug);
    onChange({ amenities: next.length ? next : undefined });
  }

  return (
    <div className={cn("grid gap-8", className)}>
      <fieldset>
        <legend className="eyebrow">Room type</legend>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
          {ROOM_TYPES.map((t) => (
            <Checkbox
              key={t}
              label={ROOM_TYPE_LABELS[t]}
              checked={rooms.includes(t)}
              onCheckedChange={(on) => toggleRoom(t, on)}
            />
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="filter-bedrooms" className="eyebrow block">
            Bedrooms
          </label>
          <Select
            id="filter-bedrooms"
            className="mt-3"
            options={BEDROOM_OPTIONS}
            value={String(filters.bedrooms ?? 0)}
            onValueChange={(v) => onChange({ bedrooms: v === "0" ? undefined : Number(v) })}
          />
        </div>
        <div>
          <label htmlFor="filter-gender" className="eyebrow block">
            Gender restriction
          </label>
          <Select
            id="filter-gender"
            className="mt-3"
            options={GENDER_RESTRICTIONS.map((g) => ({ value: g, label: GENDER_LABELS[g] }))}
            value={filters.gender ?? "any"}
            onValueChange={(v) =>
              onChange({ gender: v === "any" ? undefined : (v as GenderRestriction) })
            }
          />
        </div>
      </div>

      <Checkbox
        label="Group-friendly only"
        description="Whole units with 2 or more bedrooms that take a pond booking."
        checked={Boolean(filters.groupsOnly)}
        onCheckedChange={(on) => onChange({ groupsOnly: on || undefined })}
      />

      <fieldset>
        <legend className="eyebrow">Amenities</legend>
        <div className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {SEED_AMENITIES.map((a) => (
            <Checkbox
              key={a.slug}
              label={a.label}
              checked={amenities.includes(a.slug)}
              onCheckedChange={(on) => toggleAmenity(a.slug, on)}
            />
          ))}
        </div>
      </fieldset>
    </div>
  );
}
