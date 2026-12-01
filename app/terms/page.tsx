import Link from "next/link";
import { ContentPage } from "@/components/content/content-page";
import { ContentSection } from "@/components/content/prose";
import { CancellationTable } from "@/components/content/cancellation-table";

export const metadata = {
  title: "Terms",
  description:
    "Plain-language terms: who can use Lilypad, listing rules, how payment protection works including fees and cancellations, disputes, and fair housing.",
};

const TOC = [
  { id: "eligibility", label: "Eligibility" },
  { id: "listings", label: "Listings" },
  { id: "protection", label: "Payment protection" },
  { id: "fees", label: "Fees" },
  { id: "cancellation", label: "Cancellations" },
  { id: "disputes", label: "Disputes" },
  { id: "stipends", label: "Employer stipends" },
  { id: "fair-housing", label: "Fair housing and conduct" },
  { id: "not-a-bank", label: "What Lilypad is not" },
  { id: "test-mode", label: "Pilot and test mode" },
];

export default function TermsPage() {
  return (
    <ContentPage
      eyebrow="Terms of service"
      titleLines={["The rules, in the words", "we would use in person."]}
      intro="These terms are the agreement between you and Lilypad when you use the site. They are written to be read. Where a number matters, it is here."
      updated="Version 1. Updated November 2026. Applies to the pilot."
      toc={TOC}
    >
      <ContentSection id="eligibility" title="Eligibility">
        <ul>
          <li>You must be 18 or older.</li>
          <li>
            To message, save, book, join a pond, or list, you must verify with a .edu email, an
            employer invite, or an offer letter that we have reviewed.
          </li>
          <li>
            To publish a listing you must have verified a .edu email and you must have the right to
            sublet the place: your lease allows it, or your landlord has agreed in writing. You
            attest to this when you publish.
          </li>
          <li>
            To accept a booking, a host must complete Stripe onboarding so payouts can reach a bank
            account in their name.
          </li>
          <li>
            Employer accounts are for recruiters and program staff using a work email on a domain we
            have confirmed.
          </li>
          <li>One person, one account. We deactivate duplicates.</li>
        </ul>
      </ContentSection>

      <ContentSection id="listings" title="Listings">
        <ul>
          <li>
            Photos, price, dates, and the description must be of the actual unit and accurate on the
            day a tenant moves in.
          </li>
          <li>
            Your street address stays hidden from everyone except a tenant whose request you have
            accepted and Lilypad staff.
          </li>
          <li>
            You may pause, edit, or delete a listing at any time, except that a booking already
            requested keeps the price and dates it was requested at.
          </li>
          <li>
            Hosts must respond to a booking request within 48 hours; unanswered requests expire.
          </li>
          <li>
            We may remove a listing that is reported, that is not the host&rsquo;s to rent, or that
            breaks the fair-housing rules below.
          </li>
        </ul>
      </ContentSection>

      <ContentSection id="protection" title="Payment protection">
        <p>
          Every payment between a tenant and a host goes through Lilypad. You agree not to pay or
          collect rent, deposits, or any other amount for a Lilypad booking outside the platform.
        </p>
        <ol>
          <li>
            When a host accepts a request, the tenant pays the deposit and the first month within 72
            hours. If they do not, the booking is cancelled and the dates are released.
          </li>
          <li>
            Lilypad holds these funds, through Stripe, until the tenant confirms move-in or until 48
            hours after the check-in day pass with no open dispute. Then the first month is released
            to the host. The host receives the full rent.
          </li>
          <li>
            Later months are charged to the tenant&rsquo;s saved payment method five days before
            each rent period and released to the host on the first day of the period. The final
            period is prorated by days.
          </li>
          <li>
            The deposit is held until seven days after check-out and then refunded to the tenant,
            unless the host opens a damage claim within those seven days, in which case it is
            resolved under Disputes.
          </li>
          <li>
            If a recurring payment fails, the tenant is told immediately and again the day before
            the period; after five days unpaid the host may cancel the remaining stay without
            penalty.
          </li>
        </ol>
      </ContentSection>

      <ContentSection id="fees" title="Fees">
        <ul>
          <li>
            Tenants pay a platform fee of 6% of rent, on each rent charge, shown before paying.
            There is no fee on the deposit.
          </li>
          <li>Hosts pay nothing. The host receives the full rent on every period.</li>
          <li>
            Employers pay no platform fee during the pilot. Stipends are funded at face value.
          </li>
          <li>
            Payment processing costs are paid by Lilypad out of its fee, never deducted from the
            host.
          </li>
        </ul>
      </ContentSection>

      <ContentSection id="cancellation" title="Cancellations">
        <p>Before move-in:</p>
        <CancellationTable />
        <p>
          After move-in, a tenant who leaves early with the host&rsquo;s agreement is refunded the
          unused days of the current period; the platform fee is not refunded. Without the
          host&rsquo;s agreement, the current period is not refunded, and the host may release the
          remaining periods or not.
        </p>
      </ContentSection>

      <ContentSection id="disputes" title="Disputes">
        <ol>
          <li>
            Either party can open a dispute from the booking page while a booking is confirmed or
            active, or within seven days after check-out. Opening one pauses every pending release
            on that booking.
          </li>
          <li>Both sides have 72 hours to add messages, photos, and documents.</li>
          <li>
            A Lilypad reviewer reads the booking record, the listing, the message thread, and the
            evidence, and decides one of three outcomes: refund to the tenant, release to the host,
            or a split with specific amounts. The platform fee follows the refunded portion.
          </li>
          <li>
            The decision is final within Lilypad. It does not limit your rights under local law or
            with your card issuer.
          </li>
          <li>
            A dispute that is withdrawn by the person who opened it resumes the normal schedule.
          </li>
        </ol>
      </ContentSection>

      <ContentSection id="stipends" title="Employer stipends">
        <ul>
          <li>
            An employer pledges a stipend to a named intern and funds it by paying Lilypad. Funded
            stipend money is applied automatically to that intern&rsquo;s deposit, first month, and
            recurring rent before their card is charged.
          </li>
          <li>
            Unused stipend money is returned to the employer 30 days after the program end date, or
            sooner if the employer cancels a stipend with no amount applied.
          </li>
          <li>
            Employers see aggregate counts and stipend totals. They do not see any intern&rsquo;s
            listing, address, host, dates, or payment amounts. A host does not learn that a stipend
            exists.
          </li>
          <li>
            Accepting an invite does not create any obligation to your employer within Lilypad; the
            stipend is theirs to fund or cancel until it is applied.
          </li>
        </ul>
      </ContentSection>

      <ContentSection id="fair-housing" title="Fair housing and conduct">
        <p>
          Listings, messages, and matching on Lilypad must comply with the federal Fair Housing Act
          and the state and local laws that apply where the unit is. You may not refuse, price, or
          describe a place based on race, color, religion, national origin, sex, familial status,
          disability, or any other protected class. A gender restriction on a shared living space is
          allowed only where the law allows it for shared housing, must be stated on the listing,
          and is never inferred from a user&rsquo;s profile. Pond matching uses dates, budget,
          commute, and lifestyle answers only.
        </p>
        <p>
          We remove listings and accounts that harass, discriminate, misrepresent a unit, solicit
          off-platform payment, or scrape the site.
        </p>
      </ContentSection>

      <ContentSection id="not-a-bank" title="What Lilypad is not">
        <p>
          Lilypad is not a bank or an escrow agent. Funds are held and moved by Stripe, a licensed
          payment processor, on Lilypad&rsquo;s instructions under the rules above. Lilypad is not a
          party to the sublease between host and tenant and does not guarantee a unit, a host, or a
          tenant beyond the payment protection described here. We are not a real estate broker and
          we do not give legal or tax advice.
        </p>
      </ContentSection>

      <ContentSection id="test-mode" title="Pilot and test mode">
        <p>
          This is a pilot build. All payments run in Stripe test mode: no real money is charged,
          held, or paid out, and card numbers entered are Stripe test cards. We will update these
          terms, with a new version number and date at the top, before any real payment is
          processed.
        </p>
        <p>
          Questions about these terms go to <Link href="/contact">support</Link>.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
