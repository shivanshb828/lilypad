import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Editorial article styles: serif h2 and h3, measured paragraphs, thin rules
 * between sections, plain tables. Children are ordinary HTML; sections use
 * <ContentSection> so the table of contents can link to them.
 */
export function Prose({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "max-w-[42rem] text-[17px] leading-relaxed text-pond-ink",
        "[&_h2]:font-display [&_h2]:text-display-md [&_h2]:text-pond-ink",
        "[&_h3]:mt-8 [&_h3]:font-display [&_h3]:text-display-sm [&_h3]:text-pond-ink",
        "[&_h2+p]:mt-5 [&_h3+p]:mt-3 [&_p]:mt-5",
        "[&_a]:text-water-iris [&_a]:underline-offset-4 hover:[&_a]:underline",
        "[&_ol]:mt-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ul]:mt-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5",
        "[&_strong]:font-medium",
        "[&_table]:mt-6 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[15px]",
        "[&_th]:border-b [&_th]:border-border-strong [&_th]:py-2 [&_th]:pr-4 [&_th]:text-left [&_th]:align-bottom [&_th]:text-caption [&_th]:font-medium [&_th]:tracking-wide [&_th]:text-muted [&_th]:uppercase",
        "[&_td]:border-b [&_td]:border-border [&_td]:py-3 [&_td]:pr-4 [&_td]:align-top",
        "[&_blockquote]:mt-6 [&_blockquote]:border-l-2 [&_blockquote]:border-lotus [&_blockquote]:pl-4 [&_blockquote]:text-pond-ink",
        "[&_dd]:mt-1 [&_dd]:text-muted [&_dl]:mt-5 [&_dt]:mt-4 [&_dt]:font-medium",
        className,
      )}
      {...props}
    />
  );
}

/** One titled section with an anchor id. Sections are separated by a thin rule. */
export function ContentSection({
  id,
  title,
  children,
  className,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("border-t border-border pt-10 pb-12 first:border-t-0 first:pt-0", className)}
    >
      <h2 id={`${id}-title`} className="scroll-mt-28">
        {title}
      </h2>
      {children}
    </section>
  );
}
