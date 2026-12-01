"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { Button, Stepper, useToast } from "@/components/ui";
import { getCity } from "@/lib/demo/data";
import type { SeedListing } from "@/db/seed/data/types";
import { demo, type DemoListing, type DemoSession } from "@/lib/demo/store";
import { formToSeedListing, makeListingSlug } from "@/lib/host/listing-form";
import {
  DEFAULT_LISTING_VALUES,
  LISTING_STEPS,
  STEP_FIELDS,
  listingFormSchema,
  type ListingFormValues,
  type ListingStepKey,
} from "@/lib/host/listing.schema";
import { BasicsStep } from "./steps/basics-step";
import { LocationStep } from "./steps/location-step";
import { PhotosStep } from "./steps/photos-step";
import { PricingStep } from "./steps/pricing-step";
import { ReviewStep } from "./steps/review-step";
import { RulesStep } from "./steps/rules-step";
import { UnitStep } from "./steps/unit-step";

const STEP_INTRO: Record<ListingStepKey, { title: string; body: string }> = {
  basics: {
    title: "What are you listing?",
    body: "A specific title and an honest description get more requests than photos alone.",
  },
  location: {
    title: "Where is it?",
    body: "Tenants see the neighborhood and a shaded map area. The street address is shared only after you accept.",
  },
  unit: { title: "The unit", body: "Room type, layout, and what stays." },
  pricing: {
    title: "Price and dates",
    body: "You receive the full sublet price. The 6% platform fee is charged to the tenant on top.",
  },
  photos: {
    title: "Photos",
    body: "Three to six photos. Lead with the room the tenant will sleep in or the living room in daylight.",
  },
  rules: { title: "Rules and amenities", body: "What you expect, and what the place has." },
  review: {
    title: "Review and publish",
    body: "Check the card and the details. You can edit anything later from the dashboard.",
  },
};

export type ListingFormProps = {
  session: DemoSession;
  mode: "create" | "edit";
  /** Edit mode: the listing being edited and its current store status. */
  existing?: { listing: SeedListing; status: DemoListing["status"] };
  initialValues?: ListingFormValues;
};

/**
 * Seven-step listing form. One Zod schema validates everything; each step
 * triggers only its own fields before advancing, so Back never loses input.
 */
export function ListingForm({ session, mode, existing, initialValues }: ListingFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [stepIndex, setStepIndex] = useState(0);
  const [leaseConfirmed, setLeaseConfirmed] = useState(mode === "edit");
  const [leaseError, setLeaseError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previewSlug = useMemo(() => existing?.listing.slug ?? "preview", [existing]);

  const form = useForm<ListingFormValues>({
    resolver: zodResolver(listingFormSchema),
    defaultValues: initialValues ?? DEFAULT_LISTING_VALUES,
    mode: "onTouched",
  });

  const step = LISTING_STEPS[stepIndex] ?? LISTING_STEPS[0]!;
  const isLast = stepIndex === LISTING_STEPS.length - 1;

  useEffect(() => {
    if (stepIndex > 0) headingRef.current?.focus();
  }, [stepIndex]);

  async function next() {
    const ok = await form.trigger(STEP_FIELDS[step.key], { shouldFocus: true });
    if (ok) setStepIndex((i) => Math.min(i + 1, LISTING_STEPS.length - 1));
  }

  function back() {
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  function onInvalid(errors: FieldErrors<ListingFormValues>) {
    const bad = new Set(Object.keys(errors));
    const target = LISTING_STEPS.findIndex((s) => STEP_FIELDS[s.key].some((f) => bad.has(f)));
    if (target >= 0) setStepIndex(target);
    toast({
      title: "Some fields need attention",
      description: "We moved you to the first step with a problem.",
      variant: "error",
    });
  }

  function onValid(values: ListingFormValues) {
    if (!leaseConfirmed) {
      setLeaseError("Confirm you are allowed to sublet before publishing");
      return;
    }
    const city = getCity(values.citySlug);
    if (!city) {
      toast({ title: "Pick a launch city", variant: "error" });
      setStepIndex(1);
      return;
    }
    setSubmitting(true);
    const slug = existing?.listing.slug ?? makeListingSlug(values.title);
    const listing = formToSeedListing(
      values,
      city,
      { hostUsername: session.userId, nearestUniversitySlug: session.universitySlug ?? null },
      slug,
    );
    if (mode === "edit" && existing) {
      demo.removeListing(slug);
      demo.addListing(listing);
      if (existing.status === "paused") demo.setListingStatus(slug, "paused");
      toast({ title: "Listing updated", description: listing.title, variant: "success" });
    } else {
      demo.addListing(listing);
      toast({
        title: "Listing published",
        description: "It is live in search. Set up payouts from the dashboard when you are ready.",
        variant: "success",
      });
    }
    router.push("/host/dashboard");
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(onValid, onInvalid)}
      onKeyDown={(e) => {
        // Enter inside a text input advances the step instead of submitting early.
        if (e.key === "Enter" && !isLast && (e.target as HTMLElement).tagName === "INPUT") {
          e.preventDefault();
          void next();
        }
      }}
      // min-w-0: grid items default to min-width:auto, so a nowrap child (the photo order
      // list) would otherwise widen the page on phones instead of truncating.
      className="grid gap-10 [&>*]:min-w-0"
    >
      <Stepper steps={LISTING_STEPS.map((s) => s.label)} current={stepIndex} />

      <div>
        <p className="eyebrow">
          Step {stepIndex + 1} of {LISTING_STEPS.length}
        </p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-2 font-display text-display-md outline-none"
        >
          {STEP_INTRO[step.key].title}
        </h2>
        <p className="mt-2 max-w-xl text-muted">{STEP_INTRO[step.key].body}</p>
      </div>

      <div className="max-w-3xl">
        {step.key === "basics" ? <BasicsStep form={form} /> : null}
        {step.key === "location" ? <LocationStep form={form} /> : null}
        {step.key === "unit" ? <UnitStep form={form} /> : null}
        {step.key === "pricing" ? <PricingStep form={form} /> : null}
        {step.key === "photos" ? <PhotosStep form={form} /> : null}
        {step.key === "rules" ? <RulesStep form={form} /> : null}
      </div>
      {step.key === "review" ? (
        <ReviewStep
          values={form.getValues()}
          previewSlug={previewSlug}
          leaseConfirmed={leaseConfirmed}
          onLeaseConfirmedChange={(v) => {
            setLeaseConfirmed(v);
            if (v) setLeaseError(null);
          }}
          leaseError={leaseError}
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        {stepIndex > 0 ? (
          <Button type="button" variant="secondary" onClick={back}>
            Back
          </Button>
        ) : (
          <Link
            href="/host/dashboard"
            className="text-sm text-water-iris underline-offset-4 hover:underline"
          >
            Cancel
          </Link>
        )}
        <div className="ml-auto flex items-center gap-3">
          {isLast ? (
            // Distinct keys so a Next button is never morphed into the submit button mid-click.
            <Button key="submit" type="submit" disabled={submitting}>
              {mode === "edit" ? "Save changes" : "Publish listing"}
            </Button>
          ) : (
            <Button key="next" type="button" onClick={next}>
              Next: {LISTING_STEPS[stepIndex + 1]?.label}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
