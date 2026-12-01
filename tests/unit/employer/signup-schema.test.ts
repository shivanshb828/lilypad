import { describe, expect, it } from "vitest";
import { employerSignupSchema, isFreeMailDomain } from "@/lib/employer/signup.schema";

const valid = {
  companyName: "Acme Labs",
  workEmail: "Jane@AcmeLabs.example.com",
  website: "acmelabs.example.com",
  hqCity: "san-francisco",
  programStart: "2027-06-07",
  programEnd: "2027-08-27",
  internCount: 40,
  stipendDollars: 1500,
};

describe("employerSignupSchema", () => {
  it("accepts a complete form and lowercases the email", () => {
    const r = employerSignupSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.workEmail).toBe("jane@acmelabs.example.com");
  });

  it("rejects free-mail domains with the PRD message", () => {
    const r = employerSignupSchema.safeParse({ ...valid, workEmail: "jane@gmail.com" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toBe("Use your work email");
    expect(isFreeMailDomain("x@outlook.com")).toBe(true);
    expect(isFreeMailDomain("x@northwindrobotics.example.com")).toBe(false);
  });

  it("requires the program to end after it starts", () => {
    const r = employerSignupSchema.safeParse({ ...valid, programEnd: "2027-06-01" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.path).toEqual(["programEnd"]);
  });

  it("rejects an unknown city, a fractional intern count, and a bad website", () => {
    expect(employerSignupSchema.safeParse({ ...valid, hqCity: "atlantis" }).success).toBe(false);
    expect(employerSignupSchema.safeParse({ ...valid, internCount: 2.5 }).success).toBe(false);
    expect(employerSignupSchema.safeParse({ ...valid, website: "not a site" }).success).toBe(false);
    expect(employerSignupSchema.safeParse({ ...valid, website: "" }).success).toBe(true);
  });
});
