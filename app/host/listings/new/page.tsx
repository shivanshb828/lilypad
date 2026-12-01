import Link from "next/link";
import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { NewListing } from "@/components/host/new-listing";

export const metadata = { title: "New listing" };

export default function NewListingPage() {
  return (
    <>
      <Header />
      <main id="main" className="container-site py-10 md:py-14">
        <Link
          href="/host/dashboard"
          className="text-sm text-water-iris underline-offset-4 hover:underline"
        >
          Host dashboard
        </Link>
        <h1 className="mt-4 font-display text-display-lg">List your place</h1>
        <p className="mt-3 max-w-xl text-muted">
          About ten minutes. Everything can be edited later, and nothing is shared with tenants
          until you publish.
        </p>
        <div className="mt-10">
          <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
            <NewListing />
          </Suspense>
        </div>
      </main>
    </>
  );
}
