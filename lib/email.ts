import "server-only";

import { Resend } from "resend";
import type { ReactElement } from "react";
import { getServerEnv } from "@/lib/env";

let client: Resend | undefined;

/**
 * Send a React Email template through Resend. In development without a key
 * it logs the subject and recipient instead of sending.
 */
export async function sendEmail({
  to,
  subject,
  react,
}: {
  to: string;
  subject: string;
  react: ReactElement;
}) {
  const env = getServerEnv();
  if (!env.RESEND_API_KEY) {
    console.info("[email] (not sent, RESEND_API_KEY missing)", { to, subject });
    return { ok: true as const, id: null };
  }
  client ??= new Resend(env.RESEND_API_KEY);
  const { data, error } = await client.emails.send({ from: env.EMAIL_FROM, to, subject, react });
  if (error) {
    console.error("[email] send failed", { to, subject, error: error.message });
    return { ok: false as const, error: error.message };
  }
  return { ok: true as const, id: data?.id ?? null };
}
