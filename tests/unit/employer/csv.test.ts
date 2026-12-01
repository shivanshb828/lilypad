import { describe, expect, it } from "vitest";
import { isEmail, parseInviteInput } from "@/lib/employer/csv";

describe("parseInviteInput", () => {
  it("splits a bare list on commas, newlines, semicolons, and spaces", () => {
    const r = parseInviteInput("a@mit.edu, b@gatech.edu\nc@umich.edu; d@purdue.edu e@cmu.edu");
    expect(r.mode).toBe("list");
    expect(r.rows.map((x) => x.email)).toEqual([
      "a@mit.edu",
      "b@gatech.edu",
      "c@umich.edu",
      "d@purdue.edu",
      "e@cmu.edu",
    ]);
    expect(r.rows[0]?.cohort).toBeNull();
    expect(r.invalid).toEqual([]);
  });

  it("parses a CSV with an email,cohort,office header in any order", () => {
    const r = parseInviteInput(
      'office,email,cohort\nSan Jose HQ,"Lee, Sam" <sam.lee@utexas.edu>,Summer 2027\n,bad-email,Summer 2027\nSan Francisco office,mei.wong@utexas.edu,',
    );
    expect(r.mode).toBe("csv");
    expect(r.rows).toEqual([
      { email: "sam.lee@utexas.edu", cohort: "Summer 2027", office: "San Jose HQ" },
      { email: "mei.wong@utexas.edu", cohort: null, office: "San Francisco office" },
    ]);
    expect(r.invalid).toEqual(["bad-email"]);
  });

  it("reports invalid tokens and collapses duplicates", () => {
    const r = parseInviteInput("x@mit.edu not-an-email X@MIT.EDU");
    expect(r.rows).toHaveLength(1);
    expect(r.invalid).toEqual(["not-an-email"]);
    expect(r.duplicates).toEqual(["x@mit.edu"]);
  });

  it("returns nothing for empty input", () => {
    expect(parseInviteInput("   \n ")).toEqual({
      rows: [],
      invalid: [],
      duplicates: [],
      mode: "list",
    });
  });

  it("validates emails", () => {
    expect(isEmail("leila.hassan@mit.edu")).toBe(true);
    expect(isEmail("leila@mit")).toBe(false);
    expect(isEmail("leila hassan@mit.edu")).toBe(false);
  });
});
