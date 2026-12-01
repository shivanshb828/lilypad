import Link from "next/link";

/** One-line notice that this build runs on sample data. Mounted in the root layout. */
export function DemoBanner() {
  return (
    <div className="border-b border-border bg-pad-mist text-caption text-pad-deep">
      <div className="container-site flex h-8 items-center justify-between gap-4">
        <p>
          Demo build. Listings are sample data and anything you do is saved only in this browser.
        </p>
        <Link href="/login" className="shrink-0 underline-offset-2 hover:underline">
          Try it as a tenant, host, or employer
        </Link>
      </div>
    </div>
  );
}
