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
  Textarea,
  useToast,
} from "@/components/ui";
import { SEED_COMPANIES } from "@/db/seed/data";
import { launchCities } from "@/lib/demo/data";
import { demo, useDemoStore, type DemoSession } from "@/lib/demo/store";
import { seedPreferences } from "@/lib/ponds/adapters";
import { localPonds, useLocalPonds } from "@/lib/ponds/local-ponds";
import {
  COMMUTE_MINUTE_OPTIONS,
  DATE_FLEX_OPTIONS,
  INTRODUCTION_MAX,
  NO_COMPANY,
  PREFERENCES_DEFAULTS,
  fromStoredPreferences,
  preferencesSchema,
  toStoredPreferences,
  type PreferencesValues,
} from "@/lib/ponds/preferences.schema";
import { FormGroup } from "./form-group";

const ISO = "yyyy-MM-dd";

const SCALE_LABELS = {
  cleanliness: ["Relaxed", "", "", "", "Very tidy"],
  guests: ["Rarely", "", "", "", "Often"],
} as const;

function scaleOptions(kind: keyof typeof SCALE_LABELS) {
  return [1, 2, 3, 4, 5].map((n) => {
    const word = SCALE_LABELS[kind][n - 1];
    return { value: String(n), label: word ? `${n}, ${word.toLowerCase()}` : String(n) };
  });
}

function Section({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-8 border-t border-border py-10 md:grid-cols-[14rem_1fr]">
      <div>
        <h2 className="font-display text-display-sm">{title}</h2>
        <p className="mt-2 text-sm text-muted">{lead}</p>
      </div>
      <div className="grid gap-6">{children}</div>
    </section>
  );
}

/** POND-01: every matching_preferences field, grouped Stay, Commute, Living. */
export function PreferencesForm({ session }: { session: DemoSession }) {
  const router = useRouter();
  const { toast } = useToast();
  const { preferences } = useDemoStore();
  const { isDiscoverable } = useLocalPonds();
  const [initial] = useState<PreferencesValues>(() => {
    const stored = preferences ?? seedPreferences(session.userId) ?? null;
    if (stored) return fromStoredPreferences(stored, isDiscoverable);
    return { ...PREFERENCES_DEFAULTS, companySlug: session.companySlug ?? NO_COMPANY };
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting, isSubmitted },
  } = useForm<PreferencesValues>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: initial,
  });

  const checkIn = useWatch({ control, name: "checkIn" });
  const checkOut = useWatch({ control, name: "checkOut" });
  const companySlug = useWatch({ control, name: "companySlug" });
  const introduction = useWatch({ control, name: "introduction" });
  const offices = SEED_COMPANIES.find((c) => c.slug === companySlug)?.offices ?? [];

  const onSubmit = handleSubmit((values) => {
    demo.setPreferences(toStoredPreferences(values));
    localPonds.setDiscoverable(values.isDiscoverable);
    toast({
      title: "Preferences saved",
      description: "Suggestions use them right away.",
      variant: "success",
    });
    router.push("/ponds/suggestions");
  });

  const cityOptions = launchCities().map((c) => ({ value: c.slug, label: c.name }));
  const companyOptions = [
    { value: NO_COMPANY, label: "No employer yet" },
    ...SEED_COMPANIES.map((c) => ({ value: c.slug, label: c.name })),
  ];

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Matching preferences">
      <Section
        title="Stay"
        lead="Where, when, and what you can pay per person each month. These are hard limits: no one is suggested outside them."
      >
        <Field label="City" error={errors.citySlug?.message} required>
          {(c) => (
            <Controller
              control={control}
              name="citySlug"
              render={({ field }) => (
                <Select
                  {...c}
                  options={cityOptions}
                  value={field.value || undefined}
                  onValueChange={field.onChange}
                  placeholder="Pick a city"
                />
              )}
            />
          )}
        </Field>
        <div className="grid gap-6 sm:grid-cols-[1fr_12rem]">
          <Field
            label="Dates"
            required
            error={errors.checkIn?.message ?? errors.checkOut?.message}
            hint={checkIn && checkOut ? undefined : "Check-in to check-out."}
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
          <Field label="Flex days" hint="Days you can move either date.">
            {(c) => (
              <Controller
                control={control}
                name="dateFlexDays"
                render={({ field }) => (
                  <Select
                    {...c}
                    options={DATE_FLEX_OPTIONS.map((d) => ({
                      value: String(d),
                      label: d === 0 ? "None" : `${d} days`,
                    }))}
                    value={String(field.value)}
                    onValueChange={(v) => field.onChange(Number(v))}
                  />
                )}
              />
            )}
          </Field>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field
            label="Budget minimum, per person per month"
            error={errors.budgetMinDollars?.message}
            required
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
          <Field label="Budget maximum" error={errors.budgetMaxDollars?.message} required>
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
        <FormGroup legend="Bedroom" error={errors.bedroomPreference?.message}>
          {(ids) => (
            <Controller
              control={control}
              name="bedroomPreference"
              render={({ field }) => (
                <RadioGroup
                  aria-labelledby={ids.labelledBy}
                  variant="cards"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[
                    {
                      value: "private_only",
                      label: "Private room only",
                      description: "One bedroom per person.",
                    },
                    {
                      value: "shared_ok",
                      label: "Sharing a room is fine",
                      description: "Two people to a bedroom to lower the share.",
                    },
                  ]}
                />
              )}
            />
          )}
        </FormGroup>
      </Section>

      <Section
        title="Commute"
        lead="Your office sets the commute score once a unit is chosen. Interns at the same employer score higher together."
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Employer" error={errors.companySlug?.message}>
            {(c) => (
              <Controller
                control={control}
                name="companySlug"
                render={({ field }) => (
                  <Select
                    {...c}
                    options={companyOptions}
                    value={field.value}
                    onValueChange={(v) => {
                      field.onChange(v);
                      const next = SEED_COMPANIES.find((co) => co.slug === v)?.offices ?? [];
                      setValue("officeName", next.length === 1 ? (next[0]?.name ?? "") : "", {
                        shouldValidate: isSubmitted,
                      });
                    }}
                  />
                )}
              />
            )}
          </Field>
          <Field label="Office" error={errors.officeName?.message}>
            {(c) => (
              <Controller
                control={control}
                name="officeName"
                render={({ field }) => (
                  <Select
                    {...c}
                    options={offices.map((o) => ({ value: o.name, label: `${o.name}, ${o.city}` }))}
                    value={field.value || undefined}
                    onValueChange={field.onChange}
                    disabled={offices.length === 0}
                    placeholder={offices.length === 0 ? "Pick an employer first" : "Pick an office"}
                  />
                )}
              />
            )}
          </Field>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Longest commute you would take">
            {(c) => (
              <Controller
                control={control}
                name="maxCommuteMinutes"
                render={({ field }) => (
                  <Select
                    {...c}
                    options={COMMUTE_MINUTE_OPTIONS.map((m) => ({
                      value: String(m),
                      label: `${m} minutes`,
                    }))}
                    value={String(field.value)}
                    onValueChange={(v) => field.onChange(Number(v))}
                  />
                )}
              />
            )}
          </Field>
          <FormGroup legend="How you get there">
            {(ids) => (
              <Controller
                control={control}
                name="commuteMode"
                render={({ field }) => (
                  <RadioGroup
                    aria-labelledby={ids.labelledBy}
                    className="sm:flex-row sm:flex-wrap sm:gap-x-6"
                    value={field.value}
                    onValueChange={field.onChange}
                    options={[
                      { value: "walk", label: "Walk" },
                      { value: "bike", label: "Bike" },
                      { value: "transit", label: "Transit" },
                      { value: "drive", label: "Drive" },
                    ]}
                  />
                )}
              />
            )}
          </FormGroup>
        </div>
      </Section>

      <Section
        title="Living"
        lead="How you live at home. Only the match explanation is shown to others, never these answers."
      >
        <FormGroup
          legend="Your gender"
          hint="Used only to honor gender preferences, yours and others'."
        >
          {(ids) => (
            <Controller
              control={control}
              name="gender"
              render={({ field }) => (
                <RadioGroup
                  aria-labelledby={ids.labelledBy}
                  className="sm:flex-row sm:flex-wrap sm:gap-x-6"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[
                    { value: "woman", label: "Woman" },
                    { value: "man", label: "Man" },
                    { value: "nonbinary", label: "Nonbinary" },
                    { value: "prefer_not_to_say", label: "Prefer not to say" },
                  ]}
                />
              )}
            />
          )}
        </FormGroup>
        <FormGroup
          legend="Who you would live with"
          hint="This preference applies to the people in your pond. Listings cannot discriminate; a host's gender restriction is allowed only for shared living space under fair-housing rules."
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
        <FormGroup legend="Sleep schedule">
          {(ids) => (
            <Controller
              control={control}
              name="sleepSchedule"
              render={({ field }) => (
                <RadioGroup
                  aria-labelledby={ids.labelledBy}
                  className="sm:flex-row sm:flex-wrap sm:gap-x-6"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[
                    { value: "early", label: "Early, asleep by 11" },
                    { value: "flexible", label: "Flexible" },
                    { value: "late", label: "Late, up past 1" },
                  ]}
                />
              )}
            />
          )}
        </FormGroup>
        <FormGroup legend="Tidiness, 1 relaxed to 5 very tidy">
          {(ids) => (
            <Controller
              control={control}
              name="cleanliness"
              render={({ field }) => (
                <RadioGroup
                  aria-labelledby={ids.labelledBy}
                  className="sm:flex-row sm:flex-wrap sm:gap-x-6"
                  value={String(field.value)}
                  onValueChange={(v) => field.onChange(Number(v))}
                  options={scaleOptions("cleanliness")}
                />
              )}
            />
          )}
        </FormGroup>
        <FormGroup legend="Guests, 1 rarely to 5 often">
          {(ids) => (
            <Controller
              control={control}
              name="guests"
              render={({ field }) => (
                <RadioGroup
                  aria-labelledby={ids.labelledBy}
                  className="sm:flex-row sm:flex-wrap sm:gap-x-6"
                  value={String(field.value)}
                  onValueChange={(v) => field.onChange(Number(v))}
                  options={scaleOptions("guests")}
                />
              )}
            />
          )}
        </FormGroup>
        <FormGroup
          legend="Smoking"
          hint="Never and ok are not placed together; outside only fits with both."
        >
          {(ids) => (
            <Controller
              control={control}
              name="smoking"
              render={({ field }) => (
                <RadioGroup
                  aria-labelledby={ids.labelledBy}
                  className="sm:flex-row sm:flex-wrap sm:gap-x-6"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[
                    { value: "never", label: "Never" },
                    { value: "outside_only", label: "Outside only" },
                    { value: "ok", label: "Ok with it" },
                  ]}
                />
              )}
            />
          )}
        </FormGroup>
        <Field
          label="Introduction"
          hint={`Shared with pond-mates once you are in the same pond. ${introduction.length} of ${INTRODUCTION_MAX} characters.`}
          error={errors.introduction?.message}
        >
          {(c) => (
            <Textarea
              {...c}
              maxLength={INTRODUCTION_MAX + 50}
              placeholder="What you do this summer, how you live, and what you are looking for."
              {...register("introduction")}
            />
          )}
        </Field>
        <Controller
          control={control}
          name="isDiscoverable"
          render={({ field }) => (
            <Checkbox
              label="Show me in other people's suggestions"
              description="Turn this off and you can still see suggestions and apply to ponds; nobody sees you."
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </Section>

      <div className="flex items-center gap-4 border-t border-border pt-8">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          Save and see suggestions
        </Button>
        <p className="text-caption text-muted">Only the match explanation is ever shared.</p>
      </div>
    </form>
  );
}
