"use client";

import { RequireSession } from "@/components/demo/require-session";
import { ListingForm } from "./listing-form";

export function NewListing() {
  return (
    <RequireSession roles={["host"]} next="/host/listings/new">
      {(session) => <ListingForm session={session} mode="create" />}
    </RequireSession>
  );
}
