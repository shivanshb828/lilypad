"use client";

import { Controller } from "react-hook-form";
import { useSyncExternalStore } from "react";
import { format, parseISO } from "date-fns";
import { Checkbox, DateRangePicker, Field, Input } from "@/components/ui";
import { discountPercent, formatCents } from "@/lib/format";
import { TERM_OPTIONS } from "@/lib/host/listing.schema";
import { dollarsToCents } from "@/lib/host/listing-form";
import { cn } from "@/lib/utils";
import { asNullableNumber, asNumber, type StepProps } from "./types";

const NARROW = "(max-width: 639px)";
function subscribeNarrow(cb: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function useIsNarrow() {
  return useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

function toDate(iso: string | undefined) {
  return iso ? parseISO(iso) : undefined;
}

export function PricingStep({ form }: StepProps) {
  const { register, control, formState, watch, setValue, getValues } = form;
  const narrow = useIsNarrow();
  const e = formState.errors;
  const original = watch("originalPriceDollars");
  const price = watch("priceDollars");
  const deposit = watch("depositDollars");
  const from = watch("availableFrom");
  const to = watch("availableTo");

  const discount =
    original != null && price > 0
      ? discountPercent(dollarsToCents(original), dollarsToCents(price))
      : null;
  const depositMatchesRent = price > 0 && deposit === price;

  return (
    <div className="grid gap-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          label="Your current rent"
          hint="Optional. Shown crossed out next to the sublet price so the discount is obvious."
          error={e.originalPriceDollars?.message}
        >
          {(c) => (
            <div className="relative">
              <span
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-moss-500"
                aria-hidden="true"
              >
                $
              </span>
              <Input
                {...c}
                type="number"
                min={0}
                step={1}
                inputMode="decimal"
                className="pl-7"
                placeholder="3200"
                {...register("originalPriceDollars", { setValueAs: asNullableNumber })}
              />
            </div>
          )}
        </Field>
        <Field
          label="Monthly sublet price"
          required
          hint={
            discount
              ? `${discount}% below your current rent. Tenants see "${discount}% less".`
              : "Per month, in dollars. Most hosts list 15 to 25% under their rent."
          }
          error={e.priceDollars?.message}
        >
          {(c) => (
            <div className="relative">
              <span
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-moss-500"
                aria-hidden="true"
              >
                $
              </span>
              <Input
                {...c}
                type="number"
                min={0}
                step={1}
                inputMode="decimal"
                className="pl-7"
                placeholder="2600"
                {...register("priceDollars", {
                  setValueAs: asNumber,
                  onChange: (ev) => {
                    // Keep the deposit at one month until the host edits it on purpose.
                    const next = asNumber(ev.target.value);
                    const current = getValues("depositDollars");
                    if (next !== undefined && (!current || current === price)) {
                      setValue("depositDollars", next);
                    }
                  },
                })}
              />
            </div>
          )}
        </Field>
        <Field
          label="Deposit"
          required
          hint={
            depositMatchesRent
              ? "One month, the usual amount. Held by Lilypad and returned to the tenant after check-out."
              : "Defaults to one month of rent. Held by Lilypad and returned to the tenant after check-out."
          }
          error={e.depositDollars?.message}
        >
          {(c) => (
            <div className="flex gap-3">
              <div className="relative min-w-0 flex-1">
                <span
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-moss-500"
                  aria-hidden="true"
                >
                  $
                </span>
                <Input
                  {...c}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="decimal"
                  className="pl-7"
                  {...register("depositDollars", { setValueAs: asNumber })}
                />
              </div>
              {!depositMatchesRent && price > 0 ? (
                <button
                  type="button"
                  className="text-left text-sm text-water-iris underline-offset-4 hover:underline"
                  onClick={() =>
                    setValue("depositDollars", price, { shouldDirty: true, shouldValidate: true })
                  }
                >
                  Use one month ({formatCents(dollarsToCents(price))})
                </button>
              ) : null}
            </div>
          )}
        </Field>
        <div className="sm:self-end">
          <Controller
            name="utilitiesIncluded"
            control={control}
            render={({ field }) => (
              <Checkbox
                label="Utilities included"
                description="Water, power, gas, and internet are in the price."
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>
      </div>

      <Field
        label="Available dates"
        required
        hint="First and last day the place is available. Tenants book any stay inside this window."
        error={e.availableFrom?.message ?? e.availableTo?.message}
      >
        {(c) => (
          <DateRangePicker
            id={c.id}
            aria-describedby={c["aria-describedby"]}
            aria-invalid={c["aria-invalid"]}
            value={{ from: toDate(from), to: toDate(to) }}
            numberOfMonths={narrow ? 1 : 2}
            placeholder="Pick first and last day"
            onChange={(range) => {
              setValue("availableFrom", range?.from ? format(range.from, "yyyy-MM-dd") : "", {
                shouldDirty: true,
              });
              setValue("availableTo", range?.to ? format(range.to, "yyyy-MM-dd") : "", {
                shouldDirty: true,
                shouldValidate: Boolean(range?.from && range?.to),
              });
            }}
          />
        )}
      </Field>

      <fieldset>
        <legend className="text-sm font-medium text-pond-ink">
          Terms
          <span className="ml-1 text-lotus-deep" aria-hidden="true">
            *
          </span>
        </legend>
        <p className="mt-1 text-caption text-muted">
          Which search filters this listing appears under.
        </p>
        <Controller
          name="terms"
          control={control}
          render={({ field }) => (
            <div className="mt-3 flex flex-wrap gap-2">
              {TERM_OPTIONS.map((t) => {
                const checked = field.value.includes(t.value);
                return (
                  <label key={t.value} className="cursor-pointer">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={checked}
                      onChange={(ev) =>
                        field.onChange(
                          ev.target.checked
                            ? [...field.value, t.value]
                            : field.value.filter((v) => v !== t.value),
                        )
                      }
                    />
                    <span
                      className={cn(
                        "inline-flex h-9 items-center rounded-sm border px-3 text-sm transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-pad",
                        checked
                          ? "border-pad-deep bg-pad-mist text-pad-deep"
                          : "border-border-strong bg-white text-pond-ink hover:bg-moss-50",
                      )}
                    >
                      {t.label}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        />
        {e.terms?.message ? (
          <p role="alert" className="mt-2 text-caption text-danger">
            {e.terms.message}
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}
