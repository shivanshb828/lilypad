import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { SuggestionsScreen } from "@/components/ponds/suggestions-screen";

export const metadata = { title: "Pond suggestions" };

export default function PondSuggestionsPage() {
  return (
    <>
      <Header />
      <main id="main">
        <p className="container-site eyebrow pt-12 md:pt-16">Ponds</p>
        <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
          <SuggestionsScreen />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
