import { describe, expect, it } from "vitest";
import {
  INVITE_CODE_ALPHABET,
  INVITE_CODE_LENGTH,
  inviteCode,
  isValidInviteCodeShape,
  normalizeInviteCode,
} from "@/lib/employer/invite-code";

describe("inviteCode", () => {
  it("is 10 characters from the 32-symbol alphabet", () => {
    const code = inviteCode("northwind-robotics", "leila.hassan@mit.edu");
    expect(code).toHaveLength(INVITE_CODE_LENGTH);
    expect(INVITE_CODE_ALPHABET).toHaveLength(32);
    for (const ch of code) expect(INVITE_CODE_ALPHABET).toContain(ch);
    expect(isValidInviteCodeShape(code)).toBe(true);
  });

  it("is stable across calls and pinned to a known value", () => {
    const a = inviteCode("northwind-robotics", "leila.hassan@mit.edu");
    const b = inviteCode("northwind-robotics", "leila.hassan@mit.edu");
    expect(a).toBe(b);
    // Pinned so a link someone saved keeps working after a refactor.
    expect(a).toBe("5X0001TK8K");
  });

  it("ignores case and whitespace in the email", () => {
    expect(inviteCode("harbor-health", "  Ravi.Patel@Purdue.edu ")).toBe(
      inviteCode("harbor-health", "ravi.patel@purdue.edu"),
    );
  });

  it("differs by company and by email", () => {
    const base = inviteCode("northwind-robotics", "leila.hassan@mit.edu");
    expect(inviteCode("harbor-health", "leila.hassan@mit.edu")).not.toBe(base);
    expect(inviteCode("northwind-robotics", "daniel.kim@gatech.edu")).not.toBe(base);
  });

  it("normalizes pasted codes", () => {
    expect(normalizeInviteCode("5x00-01tk 8k")).toBe("5X0001TK8K");
    expect(isValidInviteCodeShape("3R6Z3EVNJ")).toBe(false);
    expect(isValidInviteCodeShape("3R6Z3EVNJI")).toBe(false);
  });
});
