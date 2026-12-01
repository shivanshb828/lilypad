"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Button, DateRangePicker, Field, Input, Select, useToast } from "@/components/ui";
import { demo, useDemoHydrated } from "@/lib/demo/store";
import { SEED_CITIES } from "@/db/seed/data";
import { employerSignupSchema, type EmployerSignupValues } from "@/lib/employer/signup.schema";
import { companyByEmail } from "@/lib/employer/invites";
import { slugify } from "@/lib/utils";

const CITY_OPTIONS = [...SEED_CITIES]
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .map((c) => ({
    value: c.slug,
    label: c.neighborhood ? `${c.neighborhood}, ${c.name}` : c.name,
  }));

function toDate(iso: string): Date | undefined {
  return iso ? new Date(iso + "T00:00:00") : undefined;
}

/** Employer sign-up. Demo mode: signs in as employer_admin for the matched or new company. */
export function EmployerSignupForm() {
  const router = useRouter();
  const { toast } = useToast();
  const hydrated = useDemoHydrated();
  // Read the email from the input's own change handler as well: useWatch subscribes in an
  // effect, so a value typed between the first commit and that effect would otherwise be missed.
  const [emailDraft, setEmailDraft] = useState("");
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<EmployerSignupValues>({
    resolver: zodResolver(employerSignupSchema),
    defaultValues: {
      companyName: "",
      workEmail: "",
      website: "",
      hqCity: "",
      programStart: "",
      programEnd: "",
      internCount: undefined,
      stipendDollars: undefined,
    },
  });

  const [workEmail, companyName, programStart, programEnd] = useWatch({
    control,
    name: ["workEmail", "companyName", "programStart", "programEnd"],
  });
  const existing = companyByEmail(emailDraft || workEmail || "");

  // Render the form only once the client is interactive, so nothing typed is lost to hydration.
  if (!hydrated) return <div className="min-h-[32rem]" aria-busy="true" />;

  function onSubmit(values: EmployerSignupValues) {
    const company = companyByEmail(values.workEmail);
    const companySlug = company?.slug ?? slugify(values.companyName);
    const local = values.workEmail.split("@")[0] ?? "recruiter";
    demo.signIn({
      userId: slugify(`${companySlug}-${local}`),
      email: values.workEmail,
      fullName: local
        .split(/[._-]+/)
        .filter(Boolean)
        .map((w) => w[0]!.toUpperCase() + w.slice(1))
        .join(" "),
      role: "employer_admin",
      isEduVerified: false,
      isInternVerified: false,
      companySlug,
      universitySlug: null,
    });
    toast({
      title: company ? `Signed in to ${company.name}` : `${values.companyName} is set up`,
      description: company
        ? "Your work email matches an existing account."
        : "Add offices and invite your interns.",
      variant: "success",
    });
    router.push("/employer");
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="grid gap-6"
      aria-label="Employer sign-up"
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Company name" error={errors.companyName?.message} required>
          {(c) => <Input {...c} {...register("companyName")} autoComplete="organization" />}
        </Field>
        <Field
          label="Work email"
          error={errors.workEmail?.message}
          hint="Consumer addresses such as gmail.com are not accepted."
          required
        >
          {(c) => (
            <Input
              {...c}
              {...register("workEmail", { onChange: (e) => setEmailDraft(e.target.value) })}
              type="email"
              autoComplete="email"
              inputMode="email"
            />
          )}
        </Field>
      </div>

      {existing ? (
        <div
          role="status"
          className="border-l-2 border-pad bg-pad-mist/60 px-4 py-3 text-sm text-pond-ink"
        >
          <p>
            <span className="font-medium">{existing.name}</span> already uses Lilypad for its intern
            program.{" "}
            <Link
              href={`/login?role=employer_admin&next=%2Femployer&email=${encodeURIComponent(workEmail ?? "")}`}
              className="text-water-iris underline-offset-4 hover:underline"
            >
              Sign in to the existing {existing.name} account
            </Link>
            , or continue below to join it as another admin.
          </p>
          {!companyName ? (
            <button
              type="button"
              className="mt-2 text-sm text-water-iris underline-offset-4 hover:underline"
              onClick={() =>
                setValue("companyName", existing.name, { shouldValidate: true, shouldDirty: true })
              }
            >
              Use &ldquo;{existing.name}&rdquo; as the company name
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Website" error={errors.website?.message} hint="Optional.">
          {(c) => (
            <Input {...c} {...register("website")} inputMode="url" placeholder="company.com" />
          )}
        </Field>
        <Field
          label="HQ city"
          error={errors.hqCity?.message}
          hint="The city closest to most of your interns."
          required
        >
          {(c) => (
            <Controller
              control={control}
              name="hqCity"
              render={({ field }) => (
                <Select
                  {...c}
                  options={CITY_OPTIONS}
                  value={field.value || undefined}
                  onValueChange={field.onChange}
                  placeholder="Pick a city"
                />
              )}
            />
          )}
        </Field>
      </div>

      <Field
        label="Program dates"
        error={errors.programStart?.message ?? errors.programEnd?.message}
        hint="Interns' start and end dates default to these."
        required
      >
        {(c) => (
          <DateRangePicker
            {...c}
            numberOfMonths={1}
            placeholder="Start and end"
            value={{ from: toDate(programStart), to: toDate(programEnd) }}
            onChange={(range) => {
              setValue("programStart", range?.from ? format(range.from, "yyyy-MM-dd") : "", {
                shouldValidate: true,
                shouldDirty: true,
              });
              setValue("programEnd", range?.to ? format(range.to, "yyyy-MM-dd") : "", {
                shouldValidate: true,
                shouldDirty: true,
              });
            }}
          />
        )}
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Expected intern count" error={errors.internCount?.message} required>
          {(c) => (
            <Input
              {...c}
              {...register("internCount", { valueAsNumber: true })}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
            />
          )}
        </Field>
        <Field
          label="Default stipend per intern"
          error={errors.stipendDollars?.message}
          hint="Whole dollars. You can change it per invite. Enter 0 for none."
          required
        >
          {(c) => (
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-moss-500"
              >
                $
              </span>
              <Input
                {...c}
                {...register("stipendDollars", { valueAsNumber: true })}
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                className="pl-7"
              />
            </div>
          )}
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-border pt-6">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          Create employer account
        </Button>
        <p className="max-w-md text-caption text-muted">
          By continuing you agree to the{" "}
          <Link href="/terms" className="text-water-iris underline-offset-4 hover:underline">
            terms
          </Link>
          . No platform fee for employers in the pilot.
        </p>
      </div>
    </form>
  );
}
