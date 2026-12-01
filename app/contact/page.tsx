import { ContentPage } from "@/components/content/content-page";
import { ContentSection } from "@/components/content/prose";
import { ContactForm } from "@/components/content/contact-form";

export const metadata = {
  title: "Contact",
  description:
    "Reach Lilypad support. Tenants, hosts, and employers get a reply within one business day.",
};

const TOC = [
  { id: "form", label: "Send a message" },
  { id: "support", label: "Support email" },
  { id: "urgent", label: "If something is urgent" },
];

export default function ContactPage() {
  return (
    <ContentPage
      eyebrow="Contact"
      titleLines={["A person answers."]}
      intro="Tell us who you are and what happened. Replies come from a named member of the team within one business day, usually faster during the summer move-in weeks."
      toc={TOC}
      aside={
        <p className="text-sm text-muted">
          Prefer email? Write to{" "}
          <a
            href="mailto:support@lilypad.example.com"
            className="text-water-iris underline-offset-4 hover:underline"
          >
            support@lilypad.example.com
          </a>
          .
        </p>
      }
    >
      <ContentSection id="form" title="Send a message">
        <div className="mt-6">
          <ContactForm />
        </div>
      </ContentSection>

      <ContentSection id="support" title="Support email">
        <p>
          <a href="mailto:support@lilypad.example.com">support@lilypad.example.com</a> reaches the
          same inbox as the form. Send from the email on your Lilypad account so we can find your
          booking without asking.
        </p>
      </ContentSection>

      <ContentSection id="urgent" title="If something is urgent">
        <ul>
          <li>
            A payment or move-in problem on a booking that starts within 48 hours: open a dispute
            from the booking page first, then message us. Disputes pause every release
            automatically.
          </li>
          <li>
            Someone asked you to pay outside Lilypad: send the listing link. We remove the listing
            and the account the same day.
          </li>
          <li>If you are in danger, call local emergency services before anything else.</li>
        </ul>
      </ContentSection>
    </ContentPage>
  );
}
