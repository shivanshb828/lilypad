import { describe, expect, it } from "vitest";
import { cn, errorMessage, slugify } from "@/lib/utils";

describe("cn", () => {
  it("merges conflicting tailwind classes", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
    expect(cn("text-pond-ink", false && "hidden", "bg-white")).toBe("text-pond-ink bg-white");
  });
});

describe("slugify", () => {
  it("creates url-safe slugs", () => {
    expect(slugify("Sunny 3-bed on Kelton Ave, 8 min walk to UCLA")).toBe(
      "sunny-3-bed-on-kelton-ave-8-min-walk-to-ucla",
    );
    expect(slugify("  Café  Résumé ")).toBe("cafe-resume");
  });
});

describe("errorMessage", () => {
  it("extracts messages from errors and strings", () => {
    expect(errorMessage(new Error("boom"))).toBe("boom");
    expect(errorMessage("plain")).toBe("plain");
    expect(errorMessage({ weird: true })).toBe("Something went wrong");
  });
});
