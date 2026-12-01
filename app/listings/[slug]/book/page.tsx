import { Suspense, ViewTransition } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { BookingFlow } from "@/components/listings/booking-flow";
import { SEED_LISTINGS } from "@/db/seed/data";

export function generateStaticParams() {
  return SEED_LISTINGS.map((l) => ({ slug: l.slug }));
}

export const metadata = { title: "Request to book" };

type Params = Promise<{ slug: string }>;

/** Checkout. Gated to tenants on the client; dates come from the query string. */
export default function BookPage({ params }: { params: Params }) {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        <ViewTransition default="none">
          <Suspense fallback={<div className="min-h-[60svh]" aria-busy="true" />}>
            <BookingRoute params={params} />
          </Suspense>
        </ViewTransition>
      </main>
      <Footer />
    </>
  );
}

/** Params are runtime data, so they are read inside the Suspense boundary. */
async function BookingRoute({ params }: { params: Params }) {
  const { slug } = await params;
  return <BookingFlow slug={slug} />;
}
