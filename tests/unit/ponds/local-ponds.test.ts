import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  EMPTY_LOCAL_PONDS,
  LOCAL_PONDS_KEY,
  localPonds,
  newLocalId,
  newPondId,
  readLocalPonds,
  resetLocalPondsForTests,
  useLocalPonds,
  useLocalPondsHydrated,
  type LocalPond,
} from "@/lib/ponds/local-ponds";

const pond: LocalPond = {
  id: "pond_user_abc",
  name: "Test pond",
  createdByUsername: "arjun_mehta",
  citySlug: "los-angeles",
  listingSlug: null,
  targetSize: 3,
  checkIn: "2027-06-06",
  checkOut: "2027-08-29",
  budgetMinCents: 150_000,
  budgetMaxCents: 230_000,
  genderPreference: "any",
  acceptsSuggestions: true,
  createdAt: "2027-03-02T00:00:00.000Z",
};

function stored() {
  return JSON.parse(window.localStorage.getItem(LOCAL_PONDS_KEY) ?? "null");
}

beforeEach(() => {
  window.localStorage.clear();
  resetLocalPondsForTests();
});

describe("localPonds", () => {
  it("starts empty and persists a created pond", () => {
    expect(readLocalPonds()).toEqual(EMPTY_LOCAL_PONDS);
    localPonds.addPond(pond);
    expect(readLocalPonds().ponds).toEqual([pond]);
    expect(stored().ponds).toHaveLength(1);
  });

  it("replaces a pond with the same id instead of duplicating it", () => {
    localPonds.addPond(pond);
    localPonds.addPond({ ...pond, name: "Renamed" });
    expect(readLocalPonds().ponds.map((p) => p.name)).toEqual(["Renamed"]);
  });

  it("records decisions, status, listing, invites, messages, and discoverability", () => {
    localPonds.decide("pond_1", "marcus_johnson", "accepted");
    localPonds.decide("pond_1", "someone", "declined");
    localPonds.setStatus("pond_1", "locked");
    localPonds.setListing("pond_1", "3-bed-roebling-ave-westwood-parking");
    localPonds.invite("pond_1", "noah_fischer");
    localPonds.invite("pond_1", "noah_fischer");
    localPonds.addMessage({
      id: "m1",
      pondId: "pond_1",
      senderUsername: "arjun_mehta",
      body: "hello",
      createdAt: "2027-03-02T00:00:00.000Z",
    });
    localPonds.setDiscoverable(false);

    const s = readLocalPonds();
    expect(s.decisions).toEqual({ pond_1: { marcus_johnson: "accepted", someone: "declined" } });
    expect(s.statusOverrides).toEqual({ pond_1: "locked" });
    expect(s.listingOverrides).toEqual({ pond_1: "3-bed-roebling-ave-westwood-parking" });
    expect(s.invites).toEqual([{ pondId: "pond_1", username: "noah_fischer" }]);
    expect(s.messages).toHaveLength(1);
    expect(s.isDiscoverable).toBe(false);
    expect(stored().statusOverrides.pond_1).toBe("locked");
  });

  it("reads what a previous session stored and tolerates corrupt JSON", () => {
    window.localStorage.setItem(
      LOCAL_PONDS_KEY,
      JSON.stringify({ ponds: [pond], isDiscoverable: false }),
    );
    expect(readLocalPonds().ponds).toEqual([pond]);
    expect(readLocalPonds().isDiscoverable).toBe(false);
    expect(readLocalPonds().messages).toEqual([]);

    resetLocalPondsForTests();
    window.localStorage.setItem(LOCAL_PONDS_KEY, "{not json");
    expect(readLocalPonds()).toEqual(EMPTY_LOCAL_PONDS);
  });

  it("reset clears everything", () => {
    localPonds.addPond(pond);
    localPonds.reset();
    expect(readLocalPonds()).toEqual(EMPTY_LOCAL_PONDS);
    expect(stored()).toEqual(EMPTY_LOCAL_PONDS);
  });
});

describe("useLocalPonds", () => {
  it("re-renders subscribers after a write and reports hydration", () => {
    const hook = renderHook(() => ({ state: useLocalPonds(), hydrated: useLocalPondsHydrated() }));
    expect(hook.result.current.hydrated).toBe(true);
    expect(hook.result.current.state.ponds).toEqual([]);
    act(() => localPonds.addPond(pond));
    expect(hook.result.current.state.ponds).toEqual([pond]);
  });
});

describe("ids", () => {
  it("prefixes ids and uses the given random source", () => {
    expect(newPondId(() => 0.123456789)).toMatch(/^pond_user_[0-9a-z]+$/);
    expect(newLocalId("pmsg", () => 0.5)).toMatch(/^pmsg_[0-9a-z]+$/);
    expect(newPondId(() => 0.25)).toBe(newPondId(() => 0.25));
  });
});
