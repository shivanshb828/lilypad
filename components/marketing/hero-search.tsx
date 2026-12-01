"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { format } from "date-fns";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DateRangePicker, type DateRange } from "@/components/ui/date-range-picker";
import type { SeedCity } from "@/db/seed/data/types";

export function HeroSearch({ cities }: { cities: SeedCity[] }) {
  const router = useRouter();
  const [city, setCity] = useState<string>(cities[0]?.slug ?? "");
  const [range, setRange] = useState<DateRange | undefined>();

  const options = cities.map((c) => ({
    value: c.slug,
    label: c.neighborhood ? `${c.neighborhood}, ${c.name}` : c.name,
  }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({ city });
    if (range?.from) params.set("from", format(range.from, "yyyy-MM-dd"));
    if (range?.to) params.set("to", format(range.to, "yyyy-MM-dd"));
    router.push(`/search?${params.toString()}`);
  }

  return (
    <form
      onSubmit={submit}
      className="grid max-w-3xl gap-2 rounded-md bg-white p-2 text-pond-ink md:grid-cols-[1.2fr_1.4fr_auto]"
      aria-label="Search housing"
    >
      <Select
        aria-label="City"
        options={options}
        value={city}
        onValueChange={setCity}
        className="border-transparent bg-moss-50 focus:border-pad"
      />
      <DateRangePicker
        aria-label="Dates"
        value={range}
        onChange={setRange}
        placeholder="Move in to move out"
        className="border-transparent bg-moss-50 focus:border-pad"
      />
      <Button type="submit" size="md" className="h-11">
        <Search strokeWidth={1.5} aria-hidden="true" />
        Search
      </Button>
    </form>
  );
}
