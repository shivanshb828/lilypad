import { describe, expect, it } from "vitest";
import {
  detectEmail,
  nameFromEmail,
  sessionFromEmail,
  sessionFromSeedUser,
} from "@/components/auth/email-detection";
import { codeSchema, emailSchema, safeNextPath } from "@/components/auth/login.schema";
import { SEED_USERS } from "@/db/seed/data";

describe("detectEmail", () => {
  it("matches a known university domain", () => {
    const d = detectEmail("maya.chen@ucla.edu");
    expect(d.kind).toBe("university");
    if (d.kind === "university") expect(d.message).toBe("Verified student at UCLA");
  });

  it("matches secondary domains and ignores case", () => {
    const d = detectEmail("Ethan.Park@G.UCLA.EDU");
    expect(d.kind).toBe("university");
  });

  it("matches a company domain", () => {
    const d = detectEmail("anita.desai@northwindrobotics.example.com");
    expect(d.kind).toBe("company");
    if (d.kind === "company") expect(d.message).toBe("Employer account at Northwind Robotics");
  });

  it("recognises an unknown .edu and everything else", () => {
    expect(detectEmail("x@tinycollege.edu").kind).toBe("edu");
    expect(detectEmail("x@gmail.com").kind).toBe("other");
    expect(detectEmail("x@").kind).toBe("none");
    expect(detectEmail("not an email").kind).toBe("none");
  });
});

describe("sessions", () => {
  it("uses the seed user when the email is known", () => {
    const s = sessionFromEmail("arjun.mehta@gatech.edu", "tenant");
    expect(s.userId).toBe("arjun_mehta");
    expect(s.fullName).toBe("Arjun Mehta");
    expect(s.isInternVerified).toBe(true);
    expect(s.companySlug).toBe("tidewater-analytics");
  });

  it("builds a plain session for a new .edu email", () => {
    const s = sessionFromEmail("Jamie.Lee@berkeley.edu", "host");
    expect(s).toMatchObject({
      userId: "u_jamie_lee_berkeley_edu",
      email: "jamie.lee@berkeley.edu",
      fullName: "Jamie Lee",
      role: "host",
      isEduVerified: true,
      isInternVerified: false,
      universitySlug: "uc-berkeley",
      companySlug: null,
    });
  });

  it("signs an admin in as a tenant and respects a role override", () => {
    const admin = SEED_USERS.find((u) => u.role === "admin")!;
    expect(sessionFromSeedUser(admin).role).toBe("tenant");
    const maya = SEED_USERS.find((u) => u.username === "maya_chen")!;
    expect(sessionFromSeedUser(maya, "tenant").role).toBe("tenant");
  });
});

describe("nameFromEmail", () => {
  it("title-cases the local part", () => {
    expect(nameFromEmail("arjun.mehta@x.edu")).toBe("Arjun Mehta");
    expect(nameFromEmail("sam_okoro+test@x.edu")).toBe("Sam Okoro Test");
    expect(nameFromEmail("@x.edu")).toBe("Lilypad user");
  });
});

describe("schemas", () => {
  it("validates email and code", () => {
    expect(emailSchema.safeParse({ email: " Maya@UCLA.edu " }).data).toEqual({
      email: "maya@ucla.edu",
    });
    expect(emailSchema.safeParse({ email: "nope" }).success).toBe(false);
    expect(codeSchema.safeParse({ code: "123456" }).success).toBe(true);
    expect(codeSchema.safeParse({ code: "12345" }).success).toBe(false);
    expect(codeSchema.safeParse({ code: "12345a" }).success).toBe(false);
  });

  it("only allows same-origin next paths", () => {
    expect(safeNextPath("/saved")).toBe("/saved");
    expect(safeNextPath("/listings/x/book?from=2027-06-01")).toBe(
      "/listings/x/book?from=2027-06-01",
    );
    expect(safeNextPath("//evil.example")).toBeNull();
    expect(safeNextPath("https://evil.example")).toBeNull();
    expect(safeNextPath(null)).toBeNull();
    expect(safeNextPath("")).toBeNull();
  });
});
