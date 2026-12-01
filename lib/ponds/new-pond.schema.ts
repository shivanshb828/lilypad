/**
 * Start-a-pond form. Dollars in the form, cents in the LocalPond.
 */
import { z } from "zod";
import type { LocalPond } from "./local-ponds";
import { BUDGET_MAX_DOLLARS, BUDGET_MIN_DOLLARS, ISO_DATE } from "./preferences.schema";

export const POND_MIN_SIZE = 2;
export const POND_MAX_SIZE = 6;
/** Select value meaning "no unit yet". */
export const NO_LISTING = "none";

const dollars = (label: string) =>
  z
    .number({ error: `Enter the ${label} per person in whole dollars` })
    .int(`Enter the ${label} per person in whole dollars`)
    .min(BUDGET_MIN_DOLLARS, `At least $${BUDGET_MIN_DOLLARS}`)
    .max(BUDGET_MAX_DOLLARS, `At most $${BUDGET_MAX_DOLLARS.toLocaleString("en-US")}`);

export const newPondSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Give the pond a name of at least 3 characters")
      .max(60, "Keep the name under 60 characters"),
    citySlug: z.string().min(1, "Pick a city"),
    checkIn: z.string().regex(ISO_DATE, "Pick the check-in date"),
    checkOut: z.string().regex(ISO_DATE, "Pick the check-out date"),
    targetSize: z
      .number({ error: "Pick a group size" })
      .int()
      .min(POND_MIN_SIZE, `At least ${POND_MIN_SIZE} people`)
      .max(POND_MAX_SIZE, `At most ${POND_MAX_SIZE} people`),
    budgetMinDollars: dollars("minimum"),
    budgetMaxDollars: dollars("maximum"),
    genderPreference: z.enum(["any", "women_only", "men_only"]),
    acceptsSuggestions: z.boolean(),
    listingSlug: z.string().min(1),
  })
  .refine((v) => v.checkOut > v.checkIn, {
    message: "Check-out must be after check-in",
    path: ["checkOut"],
  })
  .refine((v) => v.budgetMaxDollars >= v.budgetMinDollars, {
    message: "The maximum must be at least the minimum",
    path: ["budgetMaxDollars"],
  });

export type NewPondValues = z.infer<typeof newPondSchema>;

export const NEW_POND_DEFAULTS: NewPondValues = {
  name: "",
  citySlug: "",
  checkIn: "",
  checkOut: "",
  targetSize: 3,
  budgetMinDollars: 1200,
  budgetMaxDollars: 2000,
  genderPreference: "any",
  acceptsSuggestions: true,
  listingSlug: NO_LISTING,
};

export function toLocalPond(
  values: NewPondValues,
  meta: { id: string; createdByUsername: string; createdAt: string },
): LocalPond {
  return {
    id: meta.id,
    name: values.name.trim(),
    createdByUsername: meta.createdByUsername,
    citySlug: values.citySlug,
    listingSlug: values.listingSlug === NO_LISTING ? null : values.listingSlug,
    targetSize: values.targetSize,
    checkIn: values.checkIn,
    checkOut: values.checkOut,
    budgetMinCents: values.budgetMinDollars * 100,
    budgetMaxCents: values.budgetMaxDollars * 100,
    genderPreference: values.genderPreference,
    acceptsSuggestions: values.acceptsSuggestions,
    createdAt: meta.createdAt,
  };
}

/**
 * POND-03: dates outside the creator's own preferences by more than their
 * flex days produce a warning, not an error.
 */
export function datesOutsidePreferences(
  values: Pick<NewPondValues, "checkIn" | "checkOut">,
  prefs: { checkIn: string; checkOut: string; dateFlexDays: number } | null,
): boolean {
  if (!prefs || !ISO_DATE.test(values.checkIn) || !ISO_DATE.test(values.checkOut)) return false;
  const day = 86_400_000;
  const flex = prefs.dateFlexDays * day;
  const diffIn = Math.abs(Date.parse(values.checkIn) - Date.parse(prefs.checkIn));
  const diffOut = Math.abs(Date.parse(values.checkOut) - Date.parse(prefs.checkOut));
  return diffIn > flex || diffOut > flex;
}
