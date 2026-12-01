import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { PreferencesScreen } from "@/components/ponds/preferences-screen";

export const metadata = { title: "Matching preferences" };

export default function PondPreferencesPage() {
  return (
    <>
      <Header />
      <main id="main">
        <p className="container-site eyebrow pt-12 md:pt-16">Ponds</p>
        <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
          <PreferencesScreen />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
