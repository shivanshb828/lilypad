/**
 * What a sign-in email tells us before any code is entered. Pure so the
 * login form can show it live and tests can cover it without React.
 */
import { SEED_COMPANIES, SEED_UNIVERSITIES, SEED_USERS } from "@/db/seed/data";
import type { SeedCompany, SeedUniversity, SeedUser } from "@/db/seed/data/types";
import type { DemoRole, DemoSession } from "@/lib/demo/store";

export type EmailDetection =
  | { kind: "university"; university: SeedUniversity; message: string }
  | { kind: "company"; company: SeedCompany; message: string }
  | { kind: "edu"; message: string }
  | { kind: "other"; message: string }
  | { kind: "none" };

export function emailDomain(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 0 || at === email.length - 1) return null;
  return email.slice(at + 1).toLowerCase();
}

export function detectEmail(email: string): EmailDetection {
  const domain = emailDomain(email.trim());
  if (!domain || !domain.includes(".")) return { kind: "none" };

  const university = SEED_UNIVERSITIES.find((u) => u.emailDomains.includes(domain));
  if (university) {
    return {
      kind: "university",
      university,
      message: `Verified student at ${university.shortName}`,
    };
  }
  const company = SEED_COMPANIES.find((c) => c.emailDomains.includes(domain));
  if (company) {
    return { kind: "company", company, message: `Employer account at ${company.name}` };
  }
  if (domain.endsWith(".edu")) {
    return {
      kind: "edu",
      message: "Student email. You can pick your university after you sign in.",
    };
  }
  return {
    kind: "other",
    message: "Not a school email. You can verify with an employer invite or offer letter later.",
  };
}

export function findSeedUser(email: string): SeedUser | undefined {
  const e = email.trim().toLowerCase();
  return SEED_USERS.find((u) => u.email.toLowerCase() === e);
}

/** "arjun.mehta" -> "Arjun Mehta". */
export function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const words = local.split(/[._\-+]+/).filter(Boolean);
  if (words.length === 0) return "Lilypad user";
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}

export function userIdFromEmail(email: string): string {
  return `u_${email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")}`;
}

/** Session for a seed user. Role can be overridden by the picker; admins sign in as tenants. */
export function sessionFromSeedUser(user: SeedUser, role?: DemoRole): DemoSession {
  const seedRole: DemoRole = user.role === "admin" ? "tenant" : user.role;
  return {
    userId: user.username,
    email: user.email,
    fullName: user.fullName,
    role: role ?? seedRole,
    isEduVerified: user.isEduVerified,
    isInternVerified: user.isInternVerified,
    companySlug: user.companySlug,
    universitySlug: user.universitySlug,
  };
}

/** Session for an email we have never seen, using only what the domain tells us. */
export function sessionFromEmail(email: string, role: DemoRole): DemoSession {
  const seed = findSeedUser(email);
  if (seed) return sessionFromSeedUser(seed, role);
  const d = detectEmail(email);
  return {
    userId: userIdFromEmail(email),
    email: email.trim().toLowerCase(),
    fullName: nameFromEmail(email),
    role,
    isEduVerified: d.kind === "university" || d.kind === "edu",
    isInternVerified: false,
    companySlug: d.kind === "company" ? d.company.slug : null,
    universitySlug: d.kind === "university" ? d.university.slug : null,
  };
}
