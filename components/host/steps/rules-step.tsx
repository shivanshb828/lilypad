"use client";

import { Controller } from "react-hook-form";
import { Checkbox, Field, RadioGroup, Textarea } from "@/components/ui";
import { SEED_AMENITIES } from "@/db/seed/data";
import type { StepProps } from "./types";

const GENDER_OPTIONS = [
  { value: "any", label: "Anyone", description: "No restriction." },
  {
    value: "women_only",
    label: "Women only",
    description: "Allowed when you share the unit; say so in the description.",
  },
  {
    value: "men_only",
    label: "Men only",
    description: "Allowed when you share the unit; say so in the description.",
  },
];

const AMENITIES = [...SEED_AMENITIES].sort((a, b) => a.sortOrder - b.sortOrder);

export function RulesStep({ form }: StepProps) {
  const { register, control, formState } = form;
  const e = formState.errors;
  return (
    <div className="grid gap-8">
      <fieldset>
        <legend className="text-sm font-medium text-pond-ink">Who can book</legend>
        <p className="mt-1 text-caption text-muted">
          Fair housing law allows a gender restriction only when you share the living space.
        </p>
        <Controller
          name="genderRestriction"
          control={control}
          render={({ field }) => (
            <RadioGroup
              className="mt-3 sm:grid-cols-3"
              variant="cards"
              aria-label="Who can book"
              options={GENDER_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />
      </fieldset>

      <Field
        label="House rules"
        hint="Quiet hours, guests, shared spaces. Plain sentences; the tenant agrees to these at booking."
        error={e.houseRules?.message}
      >
        {(c) => (
          <Textarea
            {...c}
            {...register("houseRules")}
            rows={4}
            maxLength={600}
            placeholder="No smoking inside. Quiet after 11pm on weeknights; the neighbors downstairs are grad students."
          />
        )}
      </Field>

      <fieldset className="grid gap-4">
        <legend className="mb-1 text-sm font-medium text-pond-ink">Allowed</legend>
        <Controller
          name="petsAllowed"
          control={control}
          render={({ field }) => (
            <Checkbox label="Pets allowed" checked={field.value} onCheckedChange={field.onChange} />
          )}
        />
        <Controller
          name="smokingAllowed"
          control={control}
          render={({ field }) => (
            <Checkbox
              label="Smoking allowed"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
        <Controller
          name="allowsGroups"
          control={control}
          render={({ field }) => (
            <Checkbox
              label="Open to groups (ponds)"
              description="Two or more interns can book the unit together and split the rent. Only shown for 2+ bedrooms."
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-pond-ink">Amenities</legend>
        <p className="mt-1 text-caption text-muted">
          Tenants filter search by these; only check what is actually there.
        </p>
        <Controller
          name="amenities"
          control={control}
          render={({ field }) => (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {AMENITIES.map((a) => (
                <Checkbox
                  key={a.slug}
                  label={a.label}
                  checked={field.value.includes(a.slug)}
                  onCheckedChange={(checked) =>
                    field.onChange(
                      checked ? [...field.value, a.slug] : field.value.filter((s) => s !== a.slug),
                    )
                  }
                />
              ))}
            </div>
          )}
        />
        {e.amenities?.message ? (
          <p role="alert" className="mt-2 text-caption text-danger">
            {e.amenities.message}
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}
