export type TocItem = { id: string; label: string };

/** Anchor list for the sections of a content page. Plain links; the browser handles the jump. */
export function TableOfContents({ items }: { items: TocItem[] }) {
  return (
    <nav aria-label="On this page">
      <p className="eyebrow">On this page</p>
      <ol className="mt-4 space-y-2.5 text-[15px]">
        {items.map((item, i) => (
          <li key={item.id} className="flex gap-3">
            <span className="w-5 shrink-0 text-moss-400 tabular-nums" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <a
              href={`#${item.id}`}
              className="text-pond-ink underline-offset-4 hover:text-water-iris hover:underline"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
