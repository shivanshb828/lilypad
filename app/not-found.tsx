import Link from "next/link";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { buttonClassName } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="container-site flex flex-1 flex-col items-start justify-center py-24">
        <p className="eyebrow">404</p>
        <h1 className="mt-4 font-display text-display-lg">This page is not here.</h1>
        <p className="mt-4 max-w-md text-lead text-muted">
          The listing may have been removed, or the link is wrong.
        </p>
        <Link href="/search" className={buttonClassName("primary", "md", "mt-8")}>
          Browse listings
        </Link>
      </main>
      <Footer />
    </>
  );
}
