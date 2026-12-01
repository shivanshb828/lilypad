"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  Button,
  Checkbox,
  DateRangePicker,
  Field,
  Input,
  RadioGroup,
  Select,
  useToast,
} from "@/components/ui";
import { launchCities } from "@/lib/demo/data";
import { formatCents } from "@/lib/format";
import { demo, useDemoStore, type DemoSession } from "@/lib/demo/store";
import { groupFriendlyListings, seedPreferences } from "@/lib/ponds/adapters";
import { localPonds, newPondId } from "@/lib/ponds/local-ponds";
import {
  NEW_POND_DEFAULTS,
  NO_LISTING,
  POND_MAX_SIZE,
  POND_MIN_SIZE,
  datesOutsidePreferences,
  newPondSchema,
  toLocalPond,
  type NewPondValues,
} from "@/lib/ponds/new-pond.schema";
import { FormGroup } from "./form-group";

const ISO = "yyyy-MM-dd";

/** POND-03: start a pond. The creator is lead and accepted. */
export function NewPondForm({ session }: { session: DemoSession }) {
  const router = useRouter();
  const { toast } = useToast();
  const { preferences } = useDemoStore();
  const prefs = preferences ?? seedPreferences(session.userId) ?? null;
  const [initial] = useState<NewPondValues>(() =>
    prefs
      ? {
          ...NEW_POND_DEFAULTS,
          citySlug: prefs.citySlug,
          checkIn: prefs.checkIn,
          checkOut: prefs.checkOut,
          budgetMinDollars: Math.round(prefs.budgetMinCents / 100),
          budgetMaxDollars: Math.round(prefs.budgetMaxCents / 100),
          genderPreference: prefs.genderPreference,
        }
      : NEW_POND_DEFAULTS,
  );

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting, isSubmitted },
  } = useForm<NewPondValues>({ resolver: zodResolver(newPondSchema), defaultValues: initial });

  const citySlug = useWatch({ control, name: "citySlug" });
  const checkIn = useWatch({ control, name: "checkIn" });
  const checkOut = useWatch({ control, name: "checkOut" });
  const listings = citySlug ? groupFriendlyListings(citySlug) : [];
  const dateWarning = datesOutsidePreferences({ checkIn, checkOut }, prefs);

  const onSubmit = handleSubmit((values) => {
    const id = newPondId();
    localPonds.addPond(
      toLocalPond(values, {
        id,
        createdByUsername: session.userId,
        createdAt: new Date().toISOString(),
      }),
    );
    demo.addCreatedPond(id);
    demo.setPondMembership(id, "accepted");
    toast({ title: "Pond started", description: "You are the lead.", variant: "success" });
    router.push(`/ponds/${id}`);
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Start a pond" className="grid gap-6">
      <Field label="Pond name" required error={errors.name?.message}>
        {(c) => (
          <Input
            {...c}
            placeholder="Westwood 3-bed, Tidewater interns"
            maxLength={60}
            {...register("name")}
          />
        )}
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="City" required error={errors.citySlug?.message}>
          {(c) => (
            <Controller
              control={control}
              name="citySlug"
              render={({ field }) => (
                <Select
                  {...c}
                  options={launchCities().map((city) => ({ value: city.slug, label: city.name }))}
                  value={field.value || undefined}
                  onValueChange={(v) => {
                    field.onChange(v);
                    setValue("listingSlug", NO_LISTING);
                  }}
                  placeholder="Pick a city"
                />
              )}
            />
          )}
        </Field>
        <Field label="Group size" required error={errors.targetSize?.message}>
          {(c) => (
            <Controller
              control={control}
              name="targetSize"
              render={({ field }) => (
                <Select
                  {...c}
                  options={Array.from({ length: POND_MAX_SIZE - POND_MIN_SIZE + 1 }, (_, i) => {
                    const n = POND_MIN_SIZE + i;
                    return { value: String(n), label: `${n} people` };
                  })}
                  value={String(field.value)}
                  onValueChange={(v) => field.onChange(Number(v))}
                />
              )}
            />
          )}
        </Field>
      </div>
      <Field
        label="Dates"
        required
        error={errors.checkIn?.message ?? errors.checkOut?.message}
        hint={
          dateWarning
            ? "These dates are outside your own preferences by more than your flex days. You can still start the pond."
            : undefined
        }
      >
        {(c) => (
          <DateRangePicker
            {...c}
            value={{
              from: checkIn ? parseISO(checkIn) : undefined,
              to: checkOut ? parseISO(checkOut) : undefined,
            }}
            onChange={(r) => {
              const opts = { shouldValidate: isSubmitted };
              setValue("checkIn", r?.from ? format(r.from, ISO) : "", opts);
              setValue("checkOut", r?.to ? format(r.to, ISO) : "", opts);
            }}
          />
        )}
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          label="Per-person minimum, monthly"
          required
          error={errors.budgetMinDollars?.message}
        >
          {(c) => (
            <Input
              {...c}
              type="number"
              inputMode="numeric"
              min={300}
              step={50}
              {...register("budgetMinDollars", { valueAsNumber: true })}
            />
          )}
        </Field>
        <Field label="Per-person maximum" required error={errors.budgetMaxDollars?.message}>
          {(c) => (
            <Input
              {...c}
              type="number"
              inputMode="numeric"
              min={300}
              step={50}
              {...register("budgetMaxDollars", { valueAsNumber: true })}
            />
          )}
        </Field>
      </div>
      <FormGroup
        legend="Who can join"
        hint="Applies to the people in the pond. Listings cannot discriminate."
      >
        {(ids) => (
          <Controller
            control={control}
            name="genderPreference"
            render={({ field }) => (
              <RadioGroup
                aria-labelledby={ids.labelledBy}
                className="sm:flex-row sm:flex-wrap sm:gap-x-6"
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: "any", label: "Any gender" },
                  { value: "women_only", label: "Women only" },
                  { value: "men_only", label: "Men only" },
                ]}
              />
            )}
          />
        )}
      </FormGroup>
      <Field
        label="Target unit"
        hint="Optional. Group-friendly units with two or more bedrooms in the pond's city."
        error={errors.listingSlug?.message}
      >
        {(c) => (
          <Controller
            control={control}
            name="listingSlug"
            render={({ field }) => (
              <Select
                {...c}
                options={[
                  { value: NO_LISTING, label: "No unit yet" },
                  ...listings.map((l) => ({
                    value: l.slug,
                    label: `${l.title}, ${formatCents(l.priceCents)}/mo`,
                  })),
                ]}
                value={field.value}
                onValueChange={field.onChange}
                disabled={!citySlug}
              />
            )}
          />
        )}
      </Field>
      <Controller
        control={control}
        name="acceptsSuggestions"
        render={({ field }) => (
          <Checkbox
            label="Open to suggestions"
            description="Lilypad can propose compatible people for the empty seats."
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />
      <div className="flex items-center gap-4 border-t border-border pt-8">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          Start the pond
        </Button>
        <p className="text-caption text-muted">You become the lead.</p>
      </div>
    </form>
  );
}
