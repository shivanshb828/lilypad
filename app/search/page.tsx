import { Suspense, ViewTransition } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { SearchPage } from "@/components/search/search-page";

export const metadata = {
  title: "Find housing",
  description:
    "Verified summer sublets in Los Angeles, San Francisco, San Jose, Berkeley, New York, Chicago, and Champaign-Urbana. Filter by dates, price, room type, and amenities.",
};

/**
 * Server shell. Filters come from the query string, which is runtime data,
 * so the client page reads them inside Suspense.
 */
export default function SearchRoute() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        <ViewTransition default="none">
          <Suspense fallback={<div className="min-h-[60svh]" aria-busy="true" />}>
            <SearchPage />
          </Suspense>
        </ViewTransition>
      </main>
      <Footer />
    </>
  );
}
