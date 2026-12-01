import { Text } from "@react-email/components";
import { EmailLayout, emailStyles } from "../components/layout";

/**
 * Sign-in code. Supabase sends OTP emails itself by default; this template is
 * for the custom SMTP / send-email hook path so the design matches.
 */
export function OtpCodeEmail({ code, minutes = 10 }: { code: string; minutes?: number }) {
  return (
    <EmailLayout preview={`Your Lilypad sign-in code is ${code}`} heading="Your sign-in code">
      <Text style={{ margin: "0 0 20px" }}>
        Enter this code to sign in. It expires in {minutes} minutes.
      </Text>
      <Text style={emailStyles.code}>{code}</Text>
      <Text style={{ margin: "24px 0 0", color: "#51604F" }}>
        If you did not request this, you can ignore this email. Nobody can sign in without the code.
      </Text>
    </EmailLayout>
  );
}

export default OtpCodeEmail;
