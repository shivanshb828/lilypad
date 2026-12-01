import { ChevronDown } from "lucide-react";

const FAQ = [
  {
    q: "Does my lease allow this?",
    a: "Most student leases allow subletting with written permission from the landlord, and some require it. Read your lease for the words sublet, sublease, or assignment, then ask your landlord in writing before you list. You confirm you have permission on the review step; we do not contact your landlord.",
  },
  {
    q: "What if the tenant cancels?",
    a: "Before you accept, nothing has been charged and nothing changes. After you accept and the tenant pays, a cancellation more than 14 days before check-in refunds the tenant and your listing goes back to active. Within 14 days of check-in you keep the deposit. After check-in you keep the deposit and the current month, and later months are prorated by day.",
  },
  {
    q: "What about taxes?",
    a: "Payouts go to your bank account through Stripe. If you receive $600 or more in a calendar year, Stripe issues a 1099-K and reports it to the IRS. Rent you collect is generally taxable income; the rent you keep paying your landlord is usually deductible against it. Talk to a tax preparer for your situation.",
  },
  {
    q: "When exactly do I get paid?",
    a: "The deposit and first month are collected when the tenant books and released to you 48 hours after check-in, or sooner if the tenant confirms move-in. Each later month is charged to the tenant 3 days before the period starts and released to you on the 1st day of that period.",
  },
  {
    q: "Who can see my address?",
    a: "Search and the listing page show the neighborhood and a shaded area on the map, never the street address. The exact address is shared with a tenant only after you accept their request.",
  },
];

/** Plain FAQ using native disclosure elements. No JavaScript, keyboard accessible by default. */
export function HostFaq() {
  return (
    <div className="divide-y divide-border border-y border-border">
      {FAQ.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-[17px] text-pond-ink marker:content-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pad [&::-webkit-details-marker]:hidden">
            <span>{item.q}</span>
            <ChevronDown
              className="size-4 shrink-0 text-moss-600 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </summary>
          <p className="max-w-2xl pb-6 text-[15px] leading-relaxed text-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
