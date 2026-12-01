"use client";

import { Controller } from "react-hook-form";
import { Field, Input, Select } from "@/components/ui";
import { launchCities } from "@/lib/demo/data";
import type { StepProps } from "./types";

const CITY_OPTIONS = launchCities().map((c) => ({ value: c.slug, label: `${c.name}, ${c.state}` }));

export function LocationStep({ form }: StepProps) {
  const { register, control, formState } = form;

  return (
    <div className="grid gap-6">
      <Field label="City" required error={formState.errors.citySlug?.message}>
        {(c) => (
          <Controller
            name="citySlug"
            control={control}
            render={({ field }) => (
              <Select
                id={c.id}
                aria-describedby={c["aria-describedby"]}
                aria-invalid={c["aria-invalid"]}
                options={CITY_OPTIONS}
                placeholder="Pick a launch city"
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
        )}
      </Field>
      <Field
        label="Neighborhood"
        required
        hint="This is what tenants see in search. The street address stays hidden until you accept a request."
        error={formState.errors.neighborhood?.message}
      >
        {(c) => <Input {...c} {...register("neighborhood")} placeholder="Westwood" />}
      </Field>
      <div className="grid gap-6 sm:grid-cols-[1fr_10rem]">
        <Field label="Street address" required error={formState.errors.addressLine1?.message}>
          {(c) => (
            <Input
              {...c}
              {...register("addressLine1")}
              autoComplete="street-address"
              placeholder="527 Kelton Ave"
            />
          )}
        </Field>
        <Field label="ZIP code" required error={formState.errors.postalCode?.message}>
          {(c) => (
            <Input
              {...c}
              {...register("postalCode")}
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              placeholder="90024"
            />
          )}
        </Field>
      </div>
    </div>
  );
}
