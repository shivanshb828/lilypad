import Link from "next/link";
import { ContentPage } from "@/components/content/content-page";
import { ContentSection } from "@/components/content/prose";

export const metadata = {
  title: "Privacy",
  description:
    "What Lilypad collects, who can see it, what employers can and cannot see, and how to delete your account.",
};

const TOC = [
  { id: "collect", label: "What we collect" },
  { id: "use", label: "How we use it" },
  { id: "who-sees", label: "Who sees what" },
  { id: "employers", label: "What employers can and cannot see" },
  { id: "processors", label: "Services we rely on" },
  { id: "deletion", label: "Deleting your account" },
  { id: "contact", label: "Questions" },
];

export default function PrivacyPage() {
  return (
    <ContentPage
      eyebrow="Privacy"
      titleLines={["What we collect,", "and who can see it."]}
      intro="Lilypad handles addresses, money, and verification documents, so this page is specific rather than reassuring. It applies to the pilot build; we update the date below when it changes."
      updated="Version 1. Updated November 2026."
      toc={TOC}
    >
      <ContentSection id="collect" title="What we collect">
        <dl>
          <dt>Account</dt>
          <dd>
            Email, name, username, optional photo, bio, phone, and gender if you choose to add it.
            Your university or company once verified. No password exists.
          </dd>
          <dt>Verification</dt>
          <dd>
            The .edu address you verified, the employer invite you accepted, or an uploaded offer
            letter. Offer letters are stored in a private bucket, read by one reviewer, and deleted
            after the decision.
          </dd>
          <dt>Listings</dt>
          <dd>
            Street address, coordinates, photos, price, dates, rules. The street address and exact
            coordinates are private until a booking is accepted.
          </dd>
          <dt>Bookings and payments</dt>
          <dd>
            Dates, amounts, fee, stipend applied, and the status of each charge and payout. Card
            numbers never touch Lilypad; Stripe stores them and gives us a token.
          </dd>
          <dt>Messages</dt>
          <dd>
            Everything you send through the inbox, with timestamps and attachments, kept as the
            record of the booking.
          </dd>
          <dt>Matching preferences</dt>
          <dd>
            Dates, budget, commute, and lifestyle answers if you fill in the pond form. Used only to
            compute match scores.
          </dd>
          <dt>Device</dt>
          <dd>
            Standard server logs (IP address, browser, pages requested) kept for 30 days for
            security and debugging. No advertising trackers.
          </dd>
        </dl>
      </ContentSection>

      <ContentSection id="use" title="How we use it">
        <ul>
          <li>
            To verify that you are a student, an intern, or a recruiter, and to show that status to
            the people you deal with.
          </li>
          <li>
            To run bookings and payments, including holding, releasing, refunding, and disputing
            money, and to send the emails that go with each step.
          </li>
          <li>To match you with pond-mates when you ask for suggestions.</li>
          <li>To review reports, resolve disputes, and keep bad actors off the platform.</li>
          <li>
            To send transactional email (codes, receipts, booking updates). We do not send marketing
            email during the pilot.
          </li>
        </ul>
        <p>We do not sell personal data, and we do not share it with advertisers.</p>
      </ContentSection>

      <ContentSection id="who-sees" title="Who sees what">
        <table>
          <thead>
            <tr>
              <th scope="col">Data</th>
              <th scope="col">Who can see it</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Your name, photo, university, company badge, verification status</td>
              <td>
                Signed-in verified users who view your profile, message you, or receive your booking
                request
              </td>
            </tr>
            <tr>
              <td>A listing&rsquo;s street address and exact pin</td>
              <td>The host, a tenant whose request the host accepted, and Lilypad staff</td>
            </tr>
            <tr>
              <td>Your bookings, receipts, and disputes</td>
              <td>You, the other party to that booking, and Lilypad staff</td>
            </tr>
            <tr>
              <td>Your stipend and its source</td>
              <td>You and your employer&rsquo;s aggregate counts. Never the host.</td>
            </tr>
            <tr>
              <td>Your raw matching answers (sleep, cleanliness, guests, smoking)</td>
              <td>Only you. Others see a score and plain-language reasons.</td>
            </tr>
            <tr>
              <td>Messages</td>
              <td>
                Participants in the thread, and Lilypad staff when a report or dispute is opened on
                it
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          These rules are enforced in the database, not only in the interface: a query from the
          wrong account returns no rows.
        </p>
      </ContentSection>

      <ContentSection id="employers" title="What employers can and cannot see">
        <p>
          If you accepted an employer invite, your employer&rsquo;s recruiters see your email on
          their invite list with its status (pending, accepted), your cohort, your office, and the
          stipend they pledged to you. Beyond that they see counts: how many interns are invited,
          accepted, searching, housed, and the stipend totals funded, applied, and remaining.
        </p>
        <p>
          They cannot see your listing, your address or neighborhood, your host, your dates, what
          you pay, your card, your pond-mates, or your matching answers. Not for any intern, not
          even the ones they invited. The dashboard queries return integers and sums only, and the
          CSV they can export has two columns: a status and a count.
        </p>
      </ContentSection>

      <ContentSection id="processors" title="Services we rely on">
        <ul>
          <li>
            <strong>Stripe</strong> processes payments, holds funds, and stores card and bank
            details. Stripe&rsquo;s privacy policy applies to that data.
          </li>
          <li>
            <strong>Supabase</strong> hosts the database, authentication, file storage, and realtime
            messaging, in the United States.
          </li>
          <li>
            <strong>Resend</strong> delivers transactional email.
          </li>
          <li>
            <strong>Vercel</strong> serves the site and keeps request logs.
          </li>
          <li>
            <strong>Map tiles</strong> are loaded from a public tile server; your map view (not your
            identity) is visible to it.
          </li>
        </ul>
      </ContentSection>

      <ContentSection id="deletion" title="Deleting your account">
        <p>
          Go to account settings and choose &ldquo;Delete account&rdquo;. Your account is
          deactivated immediately and the auth record, profile, listings, messages, and preferences
          are deleted 30 days later. We keep booking and payment records for seven years because tax
          and payment law requires it, with your name replaced by an identifier.
        </p>
        <p>
          Deletion is blocked while you have a booking that is confirmed, active, or in dispute,
          because the other party needs the record. Finish or cancel the booking first.
        </p>
        <p>
          You can also ask for a copy of your data. Write to <Link href="/contact">support</Link>{" "}
          from the email on your account.
        </p>
      </ContentSection>

      <ContentSection id="contact" title="Questions">
        <p>
          Write to <Link href="/contact">support</Link>. A person answers within one business day.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
