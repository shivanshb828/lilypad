import { Link, Text } from "@react-email/components";
import { EmailLayout, emailStyles } from "../components/layout";

export function FundsHeldEmail({
  tenantName,
  listingTitle,
  amount,
  checkIn,
  bookingUrl,
}: {
  tenantName: string;
  listingTitle: string;
  /** Preformatted, e.g. "$8,250.00" */
  amount: string;
  /** Preformatted, e.g. "June 12" */
  checkIn: string;
  bookingUrl: string;
}) {
  return (
    <EmailLayout
      preview={`${amount} is protected until you move in`}
      heading="Your payment is protected"
    >
      <Text style={{ margin: "0 0 16px" }}>
        {tenantName}, we received {amount} for {listingTitle}. Lilypad holds it until you confirm
        you have moved in, or 48 hours after {checkIn} if nothing is disputed. Then it goes to your
        host.
      </Text>
      <Link href={bookingUrl} style={emailStyles.button}>
        View booking
      </Link>
    </EmailLayout>
  );
}

export default FundsHeldEmail;
