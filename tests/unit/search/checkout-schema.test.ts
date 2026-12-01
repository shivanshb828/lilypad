import { describe, expect, it } from "vitest";
import { cardSchema, formatCardNumber, formatExpiry } from "@/components/listings/checkout.schema";

const good = { name: "Arjun Mehta", number: "4242 4242 4242 4242", expiry: "12/39", cvc: "123" };

describe("cardSchema", () => {
  it("accepts the test card and strips spaces", () => {
    const r = cardSchema.safeParse(good);
    expect(r.success).toBe(true);
    expect(r.data?.number).toBe("4242424242424242");
  });

  it("declines any other card number", () => {
    const r = cardSchema.safeParse({ ...good, number: "4000 0000 0000 0002" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(/declined/);
  });

  it("rejects malformed and expired expiry dates", () => {
    expect(cardSchema.safeParse({ ...good, expiry: "13/30" }).success).toBe(false);
    expect(cardSchema.safeParse({ ...good, expiry: "1230" }).success).toBe(false);
    expect(cardSchema.safeParse({ ...good, expiry: "01/20" }).success).toBe(false);
  });

  it("requires a 3 or 4 digit cvc and a name", () => {
    expect(cardSchema.safeParse({ ...good, cvc: "12" }).success).toBe(false);
    expect(cardSchema.safeParse({ ...good, cvc: "1234" }).success).toBe(true);
    expect(cardSchema.safeParse({ ...good, name: "A" }).success).toBe(false);
  });
});

describe("input formatting", () => {
  it("groups card digits in fours and caps at 16", () => {
    expect(formatCardNumber("4242424242424242999")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("42 42a4")).toBe("4242 4");
  });

  it("inserts the slash in expiry", () => {
    expect(formatExpiry("1")).toBe("1");
    expect(formatExpiry("12")).toBe("12");
    expect(formatExpiry("123")).toBe("12/3");
    expect(formatExpiry("12/39")).toBe("12/39");
  });
});
