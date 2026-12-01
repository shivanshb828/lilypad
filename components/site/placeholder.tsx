import Link from "next/link";
import { Header } from "./header";
import { buttonClassName } from "@/components/ui/button";

/**
 * Temporary page body for routes that exist in the nav but are not built yet.
 * Each workstream replaces its own placeholders; see docs/ROADMAP.md.
 */
export function Placeholder({
  eyebrow,
  title,
  body,
  owner,
}: {
  eyebrow: string;
  title: string;
  body: string;
  owner: string;
}) {
  return (
    <>
      <Header />
      <main className="container-site flex flex-1 flex-col items-start justify-center py-24 md:py-32">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-4 max-w-3xl font-display text-display-lg">{title}</h1>
        <p className="mt-5 max-w-xl text-lead text-muted">{body}</p>
        <p className="mt-10 border-l-2 border-lotus pl-4 text-caption text-muted">
          Placeholder. Built by the <code>{owner}</code> workstream.
        </p>
        <Link href="/" className={buttonClassName("secondary", "md", "mt-8")}>
          Back to home
        </Link>
      </main>
    </>
  );
}
