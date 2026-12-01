import { db } from "@/db";
import { constructWebhookEvent, StripeSignatureError } from "@/lib/payments/stripe";
import { handleStripeEvent } from "@/lib/payments/webhooks";

/**
 * Stripe webhook endpoint (platform and Connect events share it; the
 * verifier tries both secrets). Must read the raw body: any JSON parsing
 * before verification breaks the signature.
 *
 * Responses:
 * - 200 processed / skipped (duplicate delivery)
 * - 400 missing or invalid signature
 * - 500 handler failure (Stripe retries with backoff)
 */
export async function POST(request: Request): Promise<Response> {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  const rawBody = await request.text();

  let event;
  try {
    event = constructWebhookEvent(rawBody, signature);
  } catch (error) {
    const message = error instanceof StripeSignatureError ? error.message : "Invalid signature";
    console.error("[payments] webhook signature rejected", { message });
    return Response.json({ error: message }, { status: 400 });
  }

  try {
    const result = await handleStripeEvent(event, db);
    if (result.status === "failed") {
      return Response.json({ error: result.error, eventId: event.id }, { status: 500 });
    }
    return Response.json(
      { received: true, status: result.status, eventId: event.id },
      { status: 200 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[payments] webhook processing threw", {
      eventId: event.id,
      type: event.type,
      message,
    });
    return Response.json({ error: message, eventId: event.id }, { status: 500 });
  }
}
