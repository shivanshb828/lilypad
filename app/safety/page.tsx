import Link from "next/link";
import { ContentPage } from "@/components/content/content-page";
import { ContentSection } from "@/components/content/prose";

export const metadata = {
  title: "Safety",
  description:
    "How Lilypad verifies people, masks addresses, keeps messages on the record, protects payments, and what to do if something feels wrong.",
};

const TOC = [
  { id: "verification", label: "Verification" },
  { id: "address", label: "Address masking" },
  { id: "messaging", label: "In-app messaging" },
  { id: "payments", label: "Payment protection" },
  { id: "red-flags", label: "Red flags" },
  { id: "report", label: "How to report and block" },
];

export default function SafetyPage() {
  return (
    <ContentPage
      eyebrow="Safety"
      titleLines={["Everyone here is verified.", "Here is what that means."]}
      intro="A listing board cannot tell you who is on the other side. Lilypad can, and it keeps the money and the conversation on the record until you are through the door."
      toc={TOC}
    >
      <ContentSection id="verification" title="Verification">
        <p>Nobody can message, save, book, or list until they have verified one of three ways.</p>
        <ul>
          <li>
            <strong>.edu email.</strong> A one-time code sent to a university address. Hosts must
            verify this way before they can publish a listing.
          </li>
          <li>
            <strong>Employer invite.</strong> A code sent by a company that uses Lilypad for its
            intern class. Accepting it marks you a verified intern of that company, and hosts see
            the company name next to your request.
          </li>
          <li>
            <strong>Offer letter.</strong> Upload the PDF; a person at Lilypad reads it and verifies
            you within one business day. The file is stored privately and deleted after review.
          </li>
        </ul>
        <p>
          There are no passwords anywhere in the product. Every sign-in is a code sent to an email
          address that we have already checked.
        </p>
      </ContentSection>

      <ContentSection id="address" title="Address masking">
        <p>
          A listing shows its neighborhood and a map pin that is deliberately offset from the real
          location. The street address is not in the page, not in the map, and not in anything your
          browser downloads, until the host accepts your booking request. Hosts are not doxxed by
          listing, and nobody can show up uninvited or approach a host off the platform.
        </p>
      </ContentSection>

      <ContentSection id="messaging" title="In-app messaging">
        <p>
          Keep the conversation inside Lilypad. Messages are delivered instantly, attached to the
          listing or pond they are about, and kept as the record if there is ever a dispute. Anyone
          who pushes to move to text, WhatsApp, or email before a booking exists is asking you to
          give up that record. You can block or report from the thread header at any point.
        </p>
      </ContentSection>

      <ContentSection id="payments" title="Payment protection">
        <p>
          You never pay a host directly. The deposit and the first month go to Lilypad, and the host
          is paid only after you confirm you have moved in, or 48 hours pass after check-in with no
          dispute. If the place is not as listed, open a dispute inside that window and a Lilypad
          reviewer decides: full refund, release to the host, or a split. The deposit is held until
          seven days after check-out and returned unless the host files a damage claim with
          evidence. The fee is 6% of rent, shown before you pay, and refunded in full when a host
          cancels.
        </p>
        <p>
          Lilypad is not a bank or an escrow agent; Stripe holds the funds. The full rules are in
          the <Link href="/terms">terms</Link> and the <Link href="/guide#protection">guide</Link>.
        </p>
      </ContentSection>

      <ContentSection id="red-flags" title="Red flags">
        <p>
          These are the patterns behind nearly every sublet scam we have seen. Any one of them is
          reason to stop.
        </p>
        <ul>
          <li>
            A request to pay a deposit, a holding fee, or anything at all outside Lilypad, by Zelle,
            Venmo, wire, crypto, or gift card.
          </li>
          <li>
            A host who cannot do a live video walk-through of the actual unit, or who sends a video
            with no date or no voice.
          </li>
          <li>
            A price well below every comparable listing in the same neighborhood, with pressure to
            decide today.
          </li>
          <li>
            A story about being abroad, in the military, or unable to meet, paired with a courier
            who will bring the keys after you pay.
          </li>
          <li>
            Photos that look like a brochure, or that come up on a reverse image search attached to
            a different address.
          </li>
          <li>
            A tenant who wants to pay more than the asking price, or who sends a check for too much
            and asks for the difference back.
          </li>
          <li>
            Anyone who asks for your bank login, your Social Security number, or a copy of your ID
            before a booking exists.
          </li>
        </ul>
        <p>
          When you tour in person, go in daylight, tell someone where you are, and meet at the
          building rather than a nearby cafe. Check that the host&rsquo;s name matches the name on
          the buzzer or the mail if you can.
        </p>
      </ContentSection>

      <ContentSection id="report" title="How to report and block">
        <ol>
          <li>
            <strong>Block</strong> from the message thread header. The thread disappears from your
            inbox and that person can no longer message you, see your listings, or apply to your
            pond.
          </li>
          <li>
            <strong>Report</strong> a listing from its page, or a person from their profile or the
            thread header. Pick a reason (scam, wrong address, discriminatory, duplicate, other) and
            say what happened. A person reviews every report. Three open reports pause a listing
            automatically.
          </li>
          <li>
            <strong>If money moved</strong>, open a dispute from the booking page. If you were asked
            to pay outside Lilypad, tell us through <Link href="/contact">contact</Link> with the
            listing link; we remove the listing and the account.
          </li>
          <li>
            <strong>If you are in danger</strong>, call local emergency services first and tell us
            afterwards.
          </li>
        </ol>
      </ContentSection>
    </ContentPage>
  );
}
