import { Suspense, ViewTransition } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { SavedListings } from "@/components/listings/saved-listings";

export const metadata = { title: "Saved listings" };

export default function SavedPage() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        <ViewTransition default="none">
          <Suspense fallback={<div className="min-h-[60svh]" aria-busy="true" />}>
            <SavedListings />
          </Suspense>
        </ViewTransition>
      </main>
      <Footer />
    </>
  );
}
