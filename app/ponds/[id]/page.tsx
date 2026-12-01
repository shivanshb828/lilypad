import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { PondDetail } from "@/components/ponds/pond-detail";
import { allPonds } from "@/lib/demo/data";

export function generateStaticParams() {
  return allPonds().map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/ponds/[id]">) {
  const { id } = await params;
  const pond = allPonds().find((p) => p.id === id);
  return { title: pond?.name ?? "Pond" };
}

/**
 * Seed ponds are prerendered; user-created ponds resolve on the client,
 * where PondDetail handles "not found" itself.
 */
export default function PondPage({ params }: PageProps<"/ponds/[id]">) {
  return (
    <>
      <Header />
      <main id="main">
        <Suspense
          fallback={<div className="container-site min-h-[40svh] py-16" aria-busy="true" />}
        >
          <PondResolver params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

async function PondResolver({ params }: { params: PageProps<"/ponds/[id]">["params"] }) {
  const { id } = await params;
  return <PondDetail id={id} />;
}
