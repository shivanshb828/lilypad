/**
 * Employer read model for demo mode: seed invites plus the ones the recruiter
 * added in this browser, each with a deterministic code and status. Pure.
 */
import { SEED_COMPANIES, SEED_USERS, type SeedCompany } from "@/db/seed/data";
import {
  INVITE_CODE_ALPHABET,
  inviteCode,
  normalizeEmail,
  normalizeInviteCode,
} from "./invite-code";

export type InviteStatus = "pending" | "accepted" | "revoked";
/** Where an accepted intern is in their search. Derived, never an address. */
export type PlacementStatus = "housed" | "searching" | "not_started";

export type EmployerInvite = {
  code: string;
  companySlug: string;
  companyName: string;
  email: string;
  cohort: string;
  officeName: string | null;
  startDate: string;
  endDate: string;
  stipendCents: number;
  status: InviteStatus;
  /** Only set for accepted invites. */
  placement: PlacementStatus | null;
  source: "seed" | "added";
};

export type AddedInvite = { email: string; cohort: string; createdAt: string };

const tenantEmails = new Set(
  SEED_USERS.filter((u) => u.role === "tenant").map((u) => normalizeEmail(u.email)),
);

/**
 * Deterministic placement for a seed invite, keyed off the first code
 * character so it never changes between loads: 2 in 5 housed, 2 in 5
 * searching, 1 in 5 not started.
 */
export function placementFor(code: string): PlacementStatus {
  const n = INVITE_CODE_ALPHABET.indexOf(code[0] ?? "0") % 5;
  if (n <= 1) return "housed";
  if (n <= 3) return "searching";
  return "not_started";
}

function seedInvitesFor(company: SeedCompany): EmployerInvite[] {
  return company.invites.map((inv) => {
    const code = inviteCode(company.slug, inv.email);
    const accepted = tenantEmails.has(normalizeEmail(inv.email));
    return {
      code,
      companySlug: company.slug,
      companyName: company.name,
      email: inv.email,
      cohort: inv.cohort,
      officeName: inv.officeName,
      startDate: inv.startDate,
      endDate: inv.endDate,
      stipendCents: inv.stipendCents,
      status: accepted ? "accepted" : "pending",
      placement: accepted ? placementFor(code) : null,
      source: "seed",
    };
  });
}

/** An account for a company that is not in the seed (created at /employers/signup). */
export type EmployerAccountView = {
  slug: string;
  name: string;
  programStartDate: string | null;
  programEndDate: string | null;
  defaultStipendCents: number;
  offices: SeedCompany["offices"];
  isSeed: boolean;
};

export function accountFor(companySlug: string, fallbackName: string): EmployerAccountView {
  const company = SEED_COMPANIES.find((c) => c.slug === companySlug);
  if (company) {
    return {
      slug: company.slug,
      name: company.name,
      programStartDate: company.employerAccount.programStartDate,
      programEndDate: company.employerAccount.programEndDate,
      defaultStipendCents: company.employerAccount.defaultStipendCents,
      offices: company.offices,
      isSeed: true,
    };
  }
  return {
    slug: companySlug,
    name: fallbackName,
    programStartDate: null,
    programEndDate: null,
    defaultStipendCents: 0,
    offices: [],
    isSeed: false,
  };
}

/**
 * Every invite the signed-in recruiter can see: seed invites for their
 * company plus the ones added in this browser (pending, default stipend).
 */
export function invitesFor(account: EmployerAccountView, added: AddedInvite[]): EmployerInvite[] {
  const company = SEED_COMPANIES.find((c) => c.slug === account.slug);
  const seed = company ? seedInvitesFor(company) : [];
  const known = new Set(seed.map((i) => normalizeEmail(i.email)));
  const extra: EmployerInvite[] = [];
  for (const a of added) {
    const email = normalizeEmail(a.email);
    if (known.has(email)) continue;
    known.add(email);
    extra.push({
      code: inviteCode(account.slug, email),
      companySlug: account.slug,
      companyName: account.name,
      email,
      cohort: a.cohort,
      officeName: null,
      startDate: account.programStartDate ?? "",
      endDate: account.programEndDate ?? "",
      stipendCents: account.defaultStipendCents,
      status: "pending",
      placement: null,
      source: "added",
    });
  }
  return [...seed, ...extra];
}

export function allSeedInvites(): EmployerInvite[] {
  return SEED_COMPANIES.flatMap(seedInvitesFor);
}

/**
 * Finds the invite behind a code. Seed invites are searched first; invites
 * added in this browser only resolve for the company they were added under.
 */
export function resolveInviteCode(
  rawCode: string,
  added: AddedInvite[] = [],
  addedUnder: { slug: string; name: string } | null = null,
): EmployerInvite | undefined {
  const code = normalizeInviteCode(rawCode);
  const seed = allSeedInvites().find((i) => i.code === code);
  if (seed) return seed;
  if (!addedUnder) return undefined;
  return invitesFor(accountFor(addedUnder.slug, addedUnder.name), added).find(
    (i) => i.code === code,
  );
}

/** "leila.hassan@mit.edu" -> "Leila Hassan". */
export function nameFromEmail(email: string): string {
  const local = normalizeEmail(email).split("@")[0] ?? "";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" ");
}

export function emailDomain(email: string): string {
  return normalizeEmail(email).split("@")[1] ?? "";
}

export function companyByEmail(email: string): SeedCompany | undefined {
  const domain = emailDomain(email);
  if (!domain) return undefined;
  return SEED_COMPANIES.find((c) => c.emailDomains.includes(domain));
}

export function companiesWithOfficeIn(citySlug: string): SeedCompany[] {
  return SEED_COMPANIES.filter((c) => c.offices.some((o) => o.citySlug === citySlug));
}
