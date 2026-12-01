"use client";

import Link from "next/link";
import { use } from "react";
import { RequireSession } from "@/components/demo/require-session";
import { EmptyState } from "@/components/ui";
import { buttonClassName } from "@/components/ui/button";
import { useDemoStore, type DemoSession } from "@/lib/demo/store";
import { editableListing } from "@/lib/host/dashboard";
import { seedListingToForm } from "@/lib/host/listing-form";
import { ListingForm } from "./listing-form";

export function EditListing({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return (
    <RequireSession roles={["host"]} next={`/host/listings/${slug}/edit`}>
      {(session) => <EditListingBody slug={slug} userId={session.userId} session={session} />}
    </RequireSession>
  );
}

function EditListingBody({
  slug,
  userId,
  session,
}: {
  slug: string;
  userId: string;
  session: DemoSession;
}) {
  const { createdListings } = useDemoStore();
  const found = editableListing(slug, userId, createdListings);
  if (!found) {
    return (
      <EmptyState
        eyebrow="Not yours to edit"
        title="We could not find that listing on your account."
        body="It may have been deleted, or it belongs to another host."
        action={
          <Link href="/host/dashboard" className={buttonClassName("secondary")}>
            Back to dashboard
          </Link>
        }
      />
    );
  }
  return (
    <ListingForm
      key={slug}
      session={session}
      mode="edit"
      existing={{ listing: found.listing, status: found.status }}
      initialValues={seedListingToForm(found.listing)}
    />
  );
}
