import { format, isSameMonth, isSameYear } from "date-fns";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const usdExact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

/** $1,850 from 185000. Whole dollars for prices. */
export function formatCents(cents: number) {
  return usd.format(cents / 100);
}

/** $1,850.00 from 185000. Exact for receipts and ledgers. */
export function formatCentsExact(cents: number) {
  return usdExact.format(cents / 100);
}

/** "Jun 10 to Aug 22" or "Dec 20, 2026 to Jan 4, 2027". */
export function formatDateRange(start: Date | string, end: Date | string) {
  const s = typeof start === "string" ? new Date(start + "T00:00:00") : start;
  const e = typeof end === "string" ? new Date(end + "T00:00:00") : end;
  if (isSameYear(s, e)) {
    if (isSameMonth(s, e)) return `${format(s, "MMM d")} to ${format(e, "d")}`;
    return `${format(s, "MMM d")} to ${format(e, "MMM d")}`;
  }
  return `${format(s, "MMM d, yyyy")} to ${format(e, "MMM d, yyyy")}`;
}

/** Percent saved vs original price, rounded, or null when not a discount. */
export function discountPercent(originalCents: number | null | undefined, priceCents: number) {
  if (!originalCents || originalCents <= priceCents) return null;
  return Math.round(((originalCents - priceCents) / originalCents) * 100);
}

export function pluralize(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
