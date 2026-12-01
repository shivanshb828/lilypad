import Link from "next/link";
import { ContentPage } from "@/components/content/content-page";
import { ContentSection } from "@/components/content/prose";
import { CancellationTable } from "@/components/content/cancellation-table";
import { discountNorms } from "@/components/marketing/city-stats";

export const metadata = {
  title: "The sublease guide",
  description:
    "Whether your lease allows subletting, how to price it, what to photograph, what to put in writing, and how Lilypad payment protection works step by step.",
};

const TOC = [
  { id: "allowed", label: "Is subletting allowed on your lease" },
  { id: "pricing", label: "Pricing" },
  { id: "photos", label: "Photos" },
  { id: "writing", label: "What to put in writing" },
  { id: "protection", label: "How payment protection works" },
  { id: "cancellation", label: "Cancellations" },
  { id: "taxes", label: "Taxes" },
];

export default function GuidePage() {
  const norms = discountNorms();
  return (
    <ContentPage
      eyebrow="The sublease guide"
      titleLines={["How to sublet your place", "without getting burned."]}
      intro="Written for students leaving for the summer and the interns moving in. Everything here applies whether or not you use Lilypad; the last two sections explain what changes when you do."
      toc={TOC}
    >
      <ContentSection id="allowed" title="Is subletting allowed on your lease">
        <p>
          Read your lease before you list. Search the PDF for &ldquo;sublet&rdquo;,
          &ldquo;sublease&rdquo;, &ldquo;assign&rdquo;, and &ldquo;occupants&rdquo;. You are looking
          at one of three situations.
        </p>
        <ul>
          <li>
            <strong>Allowed with written consent.</strong> The most common clause. Email your
            landlord or property manager with the dates and the name of the person moving in once
            you have one. Keep the reply; Lilypad asks you to attest that your lease allows
            subletting when you publish.
          </li>
          <li>
            <strong>Allowed outright.</strong> Rare in student housing, more common in older
            buildings. You still owe rent to your landlord; the subtenant pays you.
          </li>
          <li>
            <strong>Prohibited.</strong> Ask anyway. Many landlords allow a summer sublet if you ask
            in writing, because an empty unit is a risk for them too. If the answer is no, do not
            list.
          </li>
        </ul>
        <p>
          University-owned housing usually has its own process and a deadline, often in April. Check
          with your housing office before you spend time on photos.
        </p>
      </ContentSection>

      <ContentSection id="pricing" title="Pricing">
        <p>
          Summer sublets are priced below the lease. Interns know this, and a place listed at full
          rent sits. Across the {norms.total} places currently on Lilypad, {norms.withOriginal} show
          their original rent, and those are listed between {norms.minPercent}% and{" "}
          {norms.maxPercent}% below it, with a median of {norms.medianPercent}%.
        </p>
        <ul>
          <li>
            <strong>Start from your actual rent</strong>, not what you think the market is. Enter it
            as the original price; Lilypad shows the discount next to your price so the deal is
            obvious.
          </li>
          <li>
            <strong>Walkable to campus or a transit line</strong> holds value in June. Far from
            both, price lower or include parking.
          </li>
          <li>
            <strong>Utilities.</strong> Either include them and price 50 to 100 dollars higher, or
            state the monthly estimate. Do not leave it vague; it is the first question you will be
            asked.
          </li>
          <li>
            <strong>Deposit.</strong> Half a month to one month is normal. On Lilypad the deposit is
            held by the platform and returned to the tenant seven days after check-out unless you
            open a damage claim, so you do not have to argue about it on move-out day.
          </li>
        </ul>
      </ContentSection>

      <ContentSection id="photos" title="Photos">
        <p>
          Interns are choosing from another city. Photos are the whole tour. You need at least three
          to publish; six to ten is better.
        </p>
        <ul>
          <li>Shoot in daylight with the lights on and the blinds open. Phone is fine.</li>
          <li>
            One wide shot of each room from the doorway, then one of whatever matters: the desk, the
            closet, the view, the washer.
          </li>
          <li>Photograph the actual bedroom being rented, not the nicest one.</li>
          <li>
            Include the bathroom and the kitchen, even if they are shared. People assume the worst
            about what they cannot see.
          </li>
          <li>Tidy, but do not stage. A real desk with a real chair beats an empty room.</li>
        </ul>
      </ContentSection>

      <ContentSection id="writing" title="What to put in writing">
        <p>
          A sublet without a written agreement is a favor, and favors go wrong. On Lilypad the
          booking record covers the dates, the price, the deposit, and the house rules you set on
          the listing. Add anything else to the listing description or the message thread, so it is
          in the record.
        </p>
        <ul>
          <li>Exact move-in and move-out dates and times, and where the keys will be.</li>
          <li>Which rooms are included, which are off limits, and whose furniture stays.</li>
          <li>
            Guests, pets, smoking, and quiet hours. If you have roommates, their rules apply too.
          </li>
          <li>
            Who pays for what: utilities, internet, renter&rsquo;s insurance, a broken window.
          </li>
          <li>
            What counts as damage versus wear, and the condition of the place at hand-off. Take
            dated photos on move-in day.
          </li>
        </ul>
      </ContentSection>

      <ContentSection id="protection" title="How payment protection works">
        <p>
          On Lilypad the tenant never pays the host directly, and the host never has to chase a
          transfer. Here is the whole sequence.
        </p>
        <ol>
          <li>
            <strong>Request.</strong> The tenant requests the dates. The host has 48 hours to
            accept. The street address is shown to the tenant only after the host accepts.
          </li>
          <li>
            <strong>Pay.</strong> The tenant pays the deposit and the first month through Lilypad
            within 72 hours of acceptance. Lilypad&rsquo;s fee is 6% of rent, charged to the tenant
            on top of rent and shown before paying. There is no fee on the deposit. The host always
            receives the full rent.
          </li>
          <li>
            <strong>Hold.</strong> The money stays with Lilypad through Stripe. Nothing reaches the
            host before move-in.
          </li>
          <li>
            <strong>Move in and confirm.</strong> From check-in day, the tenant taps &ldquo;Confirm
            move-in&rdquo;, or 48 hours pass with no dispute. Either way the first month is released
            to the host.
          </li>
          <li>
            <strong>If something is wrong</strong>, the tenant opens a dispute inside those 48 hours
            and the release pauses until a Lilypad reviewer decides: refund to the tenant, release
            to the host, or a split.
          </li>
          <li>
            <strong>Later months</strong> are charged to the tenant&rsquo;s saved card five days
            before each rent period and released to the host on the period start. The last month is
            prorated by days.
          </li>
          <li>
            <strong>Deposit.</strong> Held until seven days after check-out, then refunded to the
            tenant in full unless the host opens a damage claim with photos.
          </li>
        </ol>
        <p>
          Lilypad is not a bank or an escrow agent. Stripe holds the funds; Lilypad decides when
          they move, under the <Link href="/terms">terms</Link>. During the pilot every payment runs
          in Stripe test mode and no real money moves.
        </p>
      </ContentSection>

      <ContentSection id="cancellation" title="Cancellations">
        <p>What each side gets back if a booking is cancelled before move-in.</p>
        <CancellationTable />
        <p>
          After move-in, an early move-out agreed with the host refunds the unused days of the
          current period; the 6% fee is not refunded. See the <Link href="/terms">terms</Link> for
          the full dispute process.
        </p>
      </ContentSection>

      <ContentSection id="taxes" title="Taxes">
        <p>
          Rent you receive from a subtenant is income. In most cases it is offset by the rent you
          are still paying your landlord for the same period, so the net is small or zero, but you
          report both numbers. Stripe issues a 1099-K to hosts who cross the federal reporting
          threshold in a calendar year; most summer hosts do not. Keep your lease, your Lilypad
          payout history, and your landlord receipts together, and ask a tax professional if you are
          not sure. This is general information, not tax advice.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
