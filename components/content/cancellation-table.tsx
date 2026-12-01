/**
 * The cancellation policy from docs/payments.md, "Cancellations before
 * move-in". Shown on the guide and the terms; keep the two in sync by
 * editing here only.
 */
export const CANCELLATION_ROWS = [
  {
    who: "Host",
    when: "Any time before check-in",
    tenant: "100%, including the 6% fee",
    host: "Nothing",
    note: "A second host cancellation in a season pauses their listings.",
  },
  {
    who: "Tenant",
    when: "More than 14 days before check-in",
    tenant: "100%, including the 6% fee",
    host: "Nothing",
    note: "A charge that was only authorized is cancelled, not refunded.",
  },
  {
    who: "Tenant",
    when: "14 days or fewer before check-in",
    tenant: "Deposit and 50% of the first month; the fee is not refunded",
    host: "50% of the first month",
    note: "The host's half is transferred when the cancellation is confirmed.",
  },
  {
    who: "A pond member",
    when: "Drops out before the group's payments are captured",
    tenant: "That member's authorization is cancelled",
    host: "Nothing yet",
    note: "The pond re-splits shares or cancels the request.",
  },
] as const;

export function CancellationTable() {
  return (
    <table>
      <caption className="sr-only">
        What each side gets back when a booking is cancelled before move-in
      </caption>
      <thead>
        <tr>
          <th scope="col">Who cancels</th>
          <th scope="col">When</th>
          <th scope="col">Tenant gets back</th>
          <th scope="col">Host gets</th>
        </tr>
      </thead>
      <tbody>
        {CANCELLATION_ROWS.map((r) => (
          <tr key={`${r.who}-${r.when}`}>
            <td className="font-medium">{r.who}</td>
            <td>{r.when}</td>
            <td>
              {r.tenant}
              <span className="mt-1 block text-caption text-muted">{r.note}</span>
            </td>
            <td>{r.host}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
