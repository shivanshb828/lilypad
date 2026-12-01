import { describe, expect, it } from "vitest";
import { aggregateCounts, aggregateCsv, placementRows } from "@/lib/employer/aggregate";
import {
  accountFor,
  allSeedInvites,
  companyByEmail,
  invitesFor,
  nameFromEmail,
  placementFor,
  resolveInviteCode,
  type EmployerInvite,
} from "@/lib/employer/invites";
import { SEED_COMPANIES, SEED_LISTINGS } from "@/db/seed/data";

const base: Omit<EmployerInvite, "email" | "status" | "placement" | "stipendCents"> = {
  code: "0000000000",
  companySlug: "x",
  companyName: "X",
  cohort: "Summer",
  officeName: null,
  startDate: "2027-06-01",
  endDate: "2027-08-31",
  source: "seed",
};

function invite(
  email: string,
  status: EmployerInvite["status"],
  placement: EmployerInvite["placement"],
  stipendCents = 100000,
): EmployerInvite {
  return { ...base, email, status, placement, stipendCents };
}

describe("aggregateCounts", () => {
  it("counts by status and sums stipends, excluding revoked", () => {
    const counts = aggregateCounts([
      invite("a@x.edu", "accepted", "housed"),
      invite("b@x.edu", "accepted", "searching"),
      invite("c@x.edu", "accepted", "not_started"),
      invite("d@x.edu", "pending", null),
      invite("e@x.edu", "revoked", null, 999999),
    ]);
    expect(counts).toEqual({
      invited: 4,
      accepted: 3,
      pending: 1,
      housed: 1,
      searching: 1,
      notStarted: 1,
      stipendPledgedCents: 400000,
      stipendFundedCents: 300000,
      stipendAppliedCents: 100000,
      stipendRemainingCents: 200000,
    });
  });

  it("returns zeros for an empty account", () => {
    const counts = aggregateCounts([]);
    expect(counts.invited).toBe(0);
    expect(placementRows(counts).every((r) => r.share === 0)).toBe(true);
  });

  it("placement rows cover every invite exactly once", () => {
    const rows = placementRows(
      aggregateCounts([
        invite("a@x.edu", "accepted", "housed"),
        invite("b@x.edu", "accepted", "housed"),
        invite("c@x.edu", "pending", null),
        invite("d@x.edu", "accepted", "searching"),
      ]),
    );
    expect(rows.reduce((t, r) => t + r.count, 0)).toBe(4);
    expect(rows.reduce((t, r) => t + r.share, 0)).toBeCloseTo(1);
  });
});

describe("aggregateCsv", () => {
  it("has only status and count columns and no personal data", () => {
    const invites = invitesFor(accountFor("northwind-robotics", ""), []);
    const csv = aggregateCsv(aggregateCounts(invites));
    const lines = csv.trimEnd().split("\n");
    expect(lines[0]).toBe("status,count");
    for (const line of lines.slice(1)) expect(line).toMatch(/^[a-z_]+,\d+$/);
    expect(csv).not.toMatch(/@/);
    for (const l of SEED_LISTINGS) expect(csv).not.toContain(l.addressLine1);
  });
});

describe("seed invites", () => {
  it("marks invites whose email is a seed tenant as accepted, the rest pending", () => {
    const invites = invitesFor(accountFor("northwind-robotics", ""), []);
    expect(invites).toHaveLength(6);
    const leila = invites.find((i) => i.email === "leila.hassan@mit.edu");
    expect(leila?.status).toBe("accepted");
    expect(leila?.placement).not.toBeNull();
    const yuki = invites.find((i) => i.email === "yuki.tanaka@umich.edu");
    expect(yuki?.status).toBe("pending");
    expect(yuki?.placement).toBeNull();
  });

  it("placement is deterministic and only has three values", () => {
    for (const i of allSeedInvites()) {
      expect(["housed", "searching", "not_started"]).toContain(placementFor(i.code));
      expect(placementFor(i.code)).toBe(placementFor(i.code));
    }
  });

  it("every seed invite has a unique code that resolves back to itself", () => {
    const all = allSeedInvites();
    const codes = new Set(all.map((i) => i.code));
    expect(codes.size).toBe(all.length);
    for (const i of all) expect(resolveInviteCode(i.code)?.email).toBe(i.email);
    expect(resolveInviteCode("ZZZZZZZZZZ")).toBeUndefined();
  });

  it("adds browser invites under the session company with the default stipend", () => {
    const account = accountFor("harbor-health", "");
    const added = [{ email: "New.Person@cmu.edu", cohort: "Chicago Summer 2027", createdAt: "" }];
    const invites = invitesFor(account, added);
    const mine = invites.find((i) => i.email === "new.person@cmu.edu");
    expect(mine?.status).toBe("pending");
    expect(mine?.stipendCents).toBe(200000);
    expect(mine?.source).toBe("added");
    expect(resolveInviteCode(mine!.code, added, { slug: "harbor-health", name: "" })?.email).toBe(
      "new.person@cmu.edu",
    );
    expect(resolveInviteCode(mine!.code, added, { slug: "northwind-robotics", name: "" })).toBe(
      undefined,
    );
  });

  it("builds an empty account for an unknown company", () => {
    const account = accountFor("acme-labs", "Acme Labs");
    expect(account.isSeed).toBe(false);
    expect(account.name).toBe("Acme Labs");
    expect(invitesFor(account, [])).toEqual([]);
  });

  it("derives a display name from the email local part", () => {
    expect(nameFromEmail("leila.hassan@mit.edu")).toBe("Leila Hassan");
    expect(nameFromEmail("ben_cohen-jr@andrew.cmu.edu")).toBe("Ben Cohen Jr");
  });

  it("matches a seed company by work email domain", () => {
    expect(companyByEmail("someone@northwindrobotics.example.com")?.slug).toBe(
      "northwind-robotics",
    );
    expect(companyByEmail("someone@gmail.com")).toBeUndefined();
    expect(SEED_COMPANIES.length).toBeGreaterThan(0);
  });
});
