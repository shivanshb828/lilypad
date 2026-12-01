/** Shown under every dashboard tab so the boundary is never out of view. */
export function PrivacyLine() {
  return (
    <p className="mt-10 border-t border-border pt-5 text-caption text-muted">
      This dashboard shows counts, stipend totals, and the invites you sent. It never shows an
      intern&rsquo;s listing, address, host, dates, or payments, and the database refuses those
      queries from employer accounts.
    </p>
  );
}
