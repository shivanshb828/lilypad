import { z } from "zod";

/** The only card accepted in test mode; the same number Stripe uses. */
export const TEST_CARD_NUMBER = "4242424242424242";

function notExpired(value: string) {
  const [mm, yy] = value.split("/");
  const month = Number(mm);
  const year = 2000 + Number(yy);
  const now = new Date();
  const expiresAfter = new Date(year, month, 0); // last day of that month
  return expiresAfter >= new Date(now.getFullYear(), now.getMonth(), 1);
}

export const cardSchema = z.object({
  name: z.string().trim().min(2, "Enter the name on the card"),
  number: z
    .string()
    .transform((s) => s.replace(/\s+/g, ""))
    .pipe(
      z
        .string()
        .regex(/^\d{16}$/, "Enter a 16-digit card number")
        .refine(
          (n) => n === TEST_CARD_NUMBER,
          "This card was declined. Check the number and try again.",
        ),
    ),
  expiry: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use MM/YY")
    .refine(notExpired, "This card has expired"),
  cvc: z
    .string()
    .trim()
    .regex(/^\d{3,4}$/, "3 or 4 digits"),
});

export type CardInput = z.input<typeof cardSchema>;
export type CardValues = z.output<typeof cardSchema>;

/** "4242424242424242" -> "4242 4242 4242 4242" while typing. */
export function formatCardNumber(raw: string): string {
  return raw
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** "0629" -> "06/29" while typing. */
export function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
