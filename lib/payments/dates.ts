/**
 * Calendar-date helpers for payment schedules and proration.
 *
 * All dates are ISO `YYYY-MM-DD` strings (matching Drizzle `date` columns) and
 * all arithmetic is done in UTC so results never depend on the server's
 * timezone or on DST.
 */

export type IsoDate = string;

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Parse `YYYY-MM-DD` into a UTC-midnight Date. Throws on malformed or impossible dates. */
export function parseIsoDate(value: IsoDate): Date {
  const match = ISO_DATE_RE.exec(value);
  if (!match) throw new RangeError(`Expected an ISO date (YYYY-MM-DD), got "${value}"`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new RangeError(`"${value}" is not a real calendar date`);
  }
  return date;
}

/** Format a Date as `YYYY-MM-DD` using its UTC fields. */
export function toIsoDate(date: Date): IsoDate {
  const y = date.getUTCFullYear().toString().padStart(4, "0");
  const m = (date.getUTCMonth() + 1).toString().padStart(2, "0");
  const d = date.getUTCDate().toString().padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((parseIsoDate(to).getTime() - parseIsoDate(from).getTime()) / MS_PER_DAY);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  if (!Number.isInteger(days)) throw new RangeError(`days must be an integer, got ${days}`);
  const d = parseIsoDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return toIsoDate(d);
}

/** Number of days in the month containing `date`. */
export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/**
 * Add calendar months, clamping the day to the end of the target month.
 * `2026-01-31` + 1 month = `2026-02-28`; `2026-05-31` + 1 = `2026-06-30`.
 */
export function addMonthsClamped(date: IsoDate, months: number): IsoDate {
  if (!Number.isInteger(months)) throw new RangeError(`months must be an integer, got ${months}`);
  const d = parseIsoDate(date);
  const totalMonths = d.getUTCFullYear() * 12 + d.getUTCMonth() + months;
  const year = Math.floor(totalMonths / 12);
  const monthIndex = totalMonths - year * 12;
  const day = Math.min(d.getUTCDate(), daysInMonth(year, monthIndex));
  return toIsoDate(new Date(Date.UTC(year, monthIndex, day)));
}

export function minIsoDate(a: IsoDate, b: IsoDate): IsoDate {
  return daysBetween(a, b) < 0 ? b : a;
}

export function isBefore(a: IsoDate, b: IsoDate): boolean {
  return daysBetween(a, b) > 0;
}
