/**
 * Matching preferences form. One schema shared by react-hook-form and the
 * (future) server action. Form values are in dollars and whole numbers;
 * `toStoredPreferences` converts to the cents-based store shape.
 */
import { z } from "zod";
import type { StoredPreferences } from "./adapters";

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const DATE_FLEX_OPTIONS = [0, 3, 7, 14] as const;
export const COMMUTE_MINUTE_OPTIONS = [20, 30, 45, 60] as const;
export const INTRODUCTION_MAX = 300;
export const BUDGET_MIN_DOLLARS = 300;
export const BUDGET_MAX_DOLLARS = 10_000;

/** Select value meaning "no company". Radix Select cannot hold an empty string. */
export const NO_COMPANY = "none";

const dollars = (label: string) =>
  z
    .number({ error: `Enter your ${label} in whole dollars` })
    .int(`Enter your ${label} in whole dollars`)
    .min(BUDGET_MIN_DOLLARS, `At least $${BUDGET_MIN_DOLLARS}`)
    .max(BUDGET_MAX_DOLLARS, `At most $${BUDGET_MAX_DOLLARS.toLocaleString("en-US")}`);

const scale = z.number().int().min(1).max(5);

export const preferencesSchema = z
  .object({
    citySlug: z.string().min(1, "Pick a city"),
    checkIn: z.string().regex(ISO_DATE, "Pick your check-in date"),
    checkOut: z.string().regex(ISO_DATE, "Pick your check-out date"),
    dateFlexDays: z.union([z.literal(0), z.literal(3), z.literal(7), z.literal(14)]),
    budgetMinDollars: dollars("minimum"),
    budgetMaxDollars: dollars("maximum"),
    companySlug: z.string().min(1),
    officeName: z.string(),
    maxCommuteMinutes: z.union([z.literal(20), z.literal(30), z.literal(45), z.literal(60)]),
    commuteMode: z.enum(["walk", "bike", "transit", "drive"]),
    gender: z.enum(["woman", "man", "nonbinary", "prefer_not_to_say"]),
    genderPreference: z.enum(["any", "women_only", "men_only"]),
    bedroomPreference: z.enum(["private_only", "shared_ok"]),
    sleepSchedule: z.enum(["early", "flexible", "late"]),
    cleanliness: scale,
    guests: scale,
    smoking: z.enum(["never", "outside_only", "ok"]),
    introduction: z.string().max(INTRODUCTION_MAX, `Keep it under ${INTRODUCTION_MAX} characters`),
    isDiscoverable: z.boolean(),
  })
  .refine((v) => v.checkOut > v.checkIn, {
    message: "Check-out must be after check-in",
    path: ["checkOut"],
  })
  .refine((v) => v.budgetMaxDollars >= v.budgetMinDollars, {
    message: "Your maximum must be at least your minimum",
    path: ["budgetMaxDollars"],
  })
  .refine((v) => v.companySlug === NO_COMPANY || v.officeName.length > 0, {
    message: "Pick the office you will work from",
    path: ["officeName"],
  });

export type PreferencesValues = z.infer<typeof preferencesSchema>;

export const PREFERENCES_DEFAULTS: PreferencesValues = {
  citySlug: "",
  checkIn: "",
  checkOut: "",
  dateFlexDays: 3,
  budgetMinDollars: 1200,
  budgetMaxDollars: 2000,
  companySlug: NO_COMPANY,
  officeName: "",
  maxCommuteMinutes: 30,
  commuteMode: "transit",
  gender: "prefer_not_to_say",
  genderPreference: "any",
  bedroomPreference: "private_only",
  sleepSchedule: "flexible",
  cleanliness: 3,
  guests: 2,
  smoking: "never",
  introduction: "",
  isDiscoverable: true,
};

function nearest<T extends number>(value: number, options: readonly T[]): T {
  let best = options[0] as T;
  for (const o of options) if (Math.abs(o - value) < Math.abs(best - value)) best = o;
  return best;
}

/** Form values from a stored (or seed) preferences row. */
export function fromStoredPreferences(
  prefs: StoredPreferences,
  isDiscoverable = true,
): PreferencesValues {
  return {
    citySlug: prefs.citySlug,
    checkIn: prefs.checkIn,
    checkOut: prefs.checkOut,
    dateFlexDays: nearest(prefs.dateFlexDays, DATE_FLEX_OPTIONS),
    budgetMinDollars: Math.round(prefs.budgetMinCents / 100),
    budgetMaxDollars: Math.round(prefs.budgetMaxCents / 100),
    companySlug: prefs.companySlug ?? NO_COMPANY,
    officeName: prefs.officeName ?? "",
    maxCommuteMinutes: nearest(prefs.maxCommuteMinutes, COMMUTE_MINUTE_OPTIONS),
    commuteMode: prefs.commuteMode,
    gender: prefs.gender,
    genderPreference: prefs.genderPreference,
    bedroomPreference: prefs.bedroomPreference,
    sleepSchedule: prefs.sleepSchedule,
    cleanliness: prefs.cleanliness,
    guests: prefs.guests,
    smoking: prefs.smoking,
    introduction: prefs.introduction,
    isDiscoverable,
  };
}

/** The store shape (cents, nullable company) from validated form values. */
export function toStoredPreferences(values: PreferencesValues): StoredPreferences {
  const hasCompany = values.companySlug !== NO_COMPANY;
  return {
    citySlug: values.citySlug,
    checkIn: values.checkIn,
    checkOut: values.checkOut,
    dateFlexDays: values.dateFlexDays,
    budgetMinCents: values.budgetMinDollars * 100,
    budgetMaxCents: values.budgetMaxDollars * 100,
    companySlug: hasCompany ? values.companySlug : null,
    officeName: hasCompany && values.officeName ? values.officeName : null,
    maxCommuteMinutes: values.maxCommuteMinutes,
    commuteMode: values.commuteMode,
    gender: values.gender,
    genderPreference: values.genderPreference,
    bedroomPreference: values.bedroomPreference,
    sleepSchedule: values.sleepSchedule,
    cleanliness: values.cleanliness as StoredPreferences["cleanliness"],
    guests: values.guests as StoredPreferences["guests"],
    smoking: values.smoking,
    introduction: values.introduction.trim(),
  };
}
