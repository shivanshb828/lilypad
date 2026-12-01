import { Placeholder } from "@/components/site/placeholder";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <Placeholder
      eyebrow="Sign in"
      title="Email code sign-in with .edu verification."
      body="Students verify with a .edu email and a one-time code. Interns verify with an employer invite or an offer letter."
      owner="marketplace-core"
    />
  );
}
