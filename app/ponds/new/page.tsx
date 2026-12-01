import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { NewPondScreen } from "@/components/ponds/new-pond-screen";

export const metadata = { title: "Start a pond" };

export default function NewPondPage() {
  return (
    <>
      <Header />
      <main id="main">
        <p className="container-site eyebrow pt-12 md:pt-16">Ponds</p>
        <Suspense fallback={<div className="min-h-[40svh]" aria-busy="true" />}>
          <NewPondScreen />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
