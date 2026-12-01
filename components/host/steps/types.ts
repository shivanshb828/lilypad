import type { UseFormReturn } from "react-hook-form";
import type { ListingFormValues } from "@/lib/host/listing.schema";

export type StepProps = { form: UseFormReturn<ListingFormValues> };

/** Turn an input's string into a number for react-hook-form; empty stays undefined so Zod reports "Enter ...". */
export function asNumber(v: unknown): number | undefined {
  if (v === "" || v == null) return undefined;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isNaN(n) ? undefined : n;
}

/** Same, but empty means "not set" (nullable optional money). */
export function asNullableNumber(v: unknown): number | null {
  const n = asNumber(v);
  return n === undefined ? null : n;
}
