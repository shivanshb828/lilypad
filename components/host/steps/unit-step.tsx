"use client";

import { Controller } from "react-hook-form";
import { Checkbox, Field, Input, RadioGroup } from "@/components/ui";
import { asNumber, type StepProps } from "./types";

const ROOM_OPTIONS = [
  {
    value: "entire_place",
    label: "Entire place",
    description: "The tenant gets the whole unit to themselves or their group.",
  },
  {
    value: "private_room",
    label: "Private room",
    description: "A bedroom of their own; kitchen and bath are shared with housemates.",
  },
  {
    value: "shared_room",
    label: "Shared room",
    description: "A bed in a room with someone else. Say who in the description.",
  },
];

export function UnitStep({ form }: StepProps) {
  const { register, control, formState } = form;
  const e = formState.errors;
  return (
    <div className="grid gap-8">
      <fieldset>
        <legend className="text-sm font-medium text-pond-ink">
          Room type
          <span className="ml-1 text-lotus-deep" aria-hidden="true">
            *
          </span>
        </legend>
        <Controller
          name="roomType"
          control={control}
          render={({ field }) => (
            <RadioGroup
              className="mt-3 sm:grid-cols-3"
              variant="cards"
              aria-label="Room type"
              options={ROOM_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />
        {e.roomType?.message ? (
          <p role="alert" className="mt-2 text-caption text-danger">
            {e.roomType.message}
          </p>
        ) : null}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Bedrooms" required hint="Enter 0 for a studio." error={e.bedrooms?.message}>
          {(c) => (
            <Input
              {...c}
              type="number"
              min={0}
              max={10}
              step={1}
              inputMode="numeric"
              {...register("bedrooms", { setValueAs: asNumber })}
            />
          )}
        </Field>
        <Field label="Bathrooms" required hint="Half steps, like 1.5." error={e.bathrooms?.message}>
          {(c) => (
            <Input
              {...c}
              type="number"
              min={0.5}
              max={10}
              step={0.5}
              inputMode="decimal"
              {...register("bathrooms", { setValueAs: asNumber })}
            />
          )}
        </Field>
        <Field
          label="Beds available"
          required
          hint="How many beds the tenant or group can use."
          error={e.bedsAvailable?.message}
        >
          {(c) => (
            <Input
              {...c}
              type="number"
              min={1}
              max={12}
              step={1}
              inputMode="numeric"
              {...register("bedsAvailable", { setValueAs: asNumber })}
            />
          )}
        </Field>
        <Field
          label="Max people"
          required
          hint="Guest capacity for the stay."
          error={e.maxOccupants?.message}
        >
          {(c) => (
            <Input
              {...c}
              type="number"
              min={1}
              max={12}
              step={1}
              inputMode="numeric"
              {...register("maxOccupants", { setValueAs: asNumber })}
            />
          )}
        </Field>
      </div>

      <Controller
        name="furnished"
        control={control}
        render={({ field }) => (
          <Checkbox
            label="Furnished"
            description="Bed, desk, and the basics stay. Interns rarely bring furniture."
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />
    </div>
  );
}
