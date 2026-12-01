import Link from "next/link";
import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { EditListing } from "@/components/host/edit-listing";

export const metadata = { title: "Edit listing" };

export default function EditListingPage({ params }: PageProps<"/host/listings/[slug]/edit">) {
  return (
    <>
      <Suspense fallback={<div className="h-16 border-b border-border md:h-20" />}>
        <Header />
      </Suspense>
      <main id="main" className="container-site py-10 md:py-14">
        <Link
          href="/host/dashboard"
          className="text-sm text-water-iris underline-offset-4 hover:underline"
        >
          Host dashboard
        </Link>
        <h1 className="mt-4 font-display text-display-lg">Edit listing</h1>
        <p className="mt-3 max-w-xl text-muted">
          Changes go live right away. Requests already made keep the price and dates they were made
          with.
        </p>
        <div className="mt-10">
          <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
            <EditListing params={params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
