import Link from "next/link";
import type { ReactNode } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { LineReveal, ClipReveal } from "@/components/motion";
import { Prose } from "./prose";
import { TableOfContents, type TocItem } from "./table-of-contents";

export type { TocItem };

/**
 * Shell for the guide, safety, privacy, terms, and contact pages: eyebrow,
 * masked title reveal, intro, a sticky table of contents on the left at
 * desktop widths, and the article on the right.
 */
export function ContentPage({
  eyebrow,
  titleLines,
  intro,
  updated,
  toc,
  children,
  aside,
}: {
  eyebrow: string;
  titleLines: string[];
  intro: string;
  /** "Updated November 2026", shown for versioned legal pages. */
  updated?: string;
  toc: TocItem[];
  children: ReactNode;
  /** Optional block under the table of contents (e.g. a support email line). */
  aside?: ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="container-site pt-14 pb-24 md:pt-20 md:pb-32">
        <div className="max-w-3xl">
          <p className="eyebrow">{eyebrow}</p>
          <LineReveal
            as="h1"
            immediate
            lines={titleLines}
            className="mt-4 font-display text-display-xl"
          />
          <ClipReveal direction="up" immediate delay={0.3} duration={0.8}>
            <p className="mt-6 max-w-2xl text-lead text-muted">{intro}</p>
            {updated ? <p className="mt-4 text-caption text-muted">{updated}</p> : null}
          </ClipReveal>
        </div>

        <div className="mt-16 grid gap-12 border-t border-border pt-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-3">
            <div className="lg:sticky lg:top-28">
              <TableOfContents items={toc} />
              {aside ? <div className="mt-8 border-t border-border pt-6">{aside}</div> : null}
            </div>
          </div>
          <Prose className="lg:col-span-8 lg:col-start-5">{children}</Prose>
        </div>

        <div className="mt-12 border-t border-border pt-8 text-sm text-muted">
          <p>
            Something unclear? Write to{" "}
            <Link href="/contact" className="text-water-iris underline-offset-4 hover:underline">
              support
            </Link>{" "}
            and a person answers within one business day.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
