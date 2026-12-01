import { expect, test, type Page } from "@playwright/test";

/**
 * Pond flows on the demo store. Sessions are seeded straight into
 * localStorage (key lilypad-demo-v1) before any script runs. Fields match
 * db/seed/data/users.ts.
 */
const ARJUN = {
  userId: "arjun_mehta",
  email: "arjun.mehta@gatech.edu",
  fullName: "Arjun Mehta",
  role: "tenant",
  isEduVerified: true,
  isInternVerified: true,
  companySlug: "tidewater-analytics",
  universitySlug: "georgia-tech",
};

const CHLOE = {
  userId: "chloe_dubois",
  email: "chloe.dubois@umich.edu",
  fullName: "Chloe Dubois",
  role: "tenant",
  isEduVerified: true,
  isInternVerified: true,
  companySlug: "tidewater-analytics",
  universitySlug: "umich",
};

/** Raw lifestyle answers must never appear in page text (POND-12). */
const RAW_ANSWER_PATTERNS = [
  /cleanliness:\s*\d/i,
  /guests:\s*\d/i,
  /\b[1-5]\s*\/\s*5\b/,
  /sleep schedule:\s*(early|late|flexible)\b/i,
  /smoking:\s*(never|ok|outside)\b/i,
  /\b(early|late) sleeper/i,
];

async function seedSession(page: Page, session: Record<string, unknown>) {
  await page.addInitScript((s) => {
    window.localStorage.setItem("lilypad-demo-v1", JSON.stringify({ session: s }));
  }, session);
}

test.describe("ponds landing", () => {
  test("lists seed ponds with filters and no emojis", async ({ page }) => {
    await page.goto("/ponds");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Three bedrooms");
    const cards = page.getByTestId("pond-card");
    await expect(cards).toHaveCount(4);
    await expect(cards.first()).toContainText("Tidewater Westwood 3-bed");

    await page.getByLabel("Status").click();
    await page.getByRole("option", { name: "Locked" }).click();
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Northwind SF, Folsom St");

    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  test("asks for a session before preferences", async ({ page }) => {
    await page.goto("/ponds/preferences");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in to continue.");
    await expect(page.locator("#main").getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fponds%2Fpreferences&role=tenant",
    );
  });
});

test.describe("suggestions", () => {
  test("shows scored people with explanations and no raw answers", async ({ page }) => {
    await seedSession(page, ARJUN);
    await page.goto("/ponds/suggestions");

    const cards = page.getByTestId("suggestion-card");
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThanOrEqual(1);
    await expect(cards.first()).toContainText("Chloe D.");
    await expect(cards.first()).toContainText("Match score 88 out of 100");

    for (const label of ["Dates", "Budget", "Sleep schedule", "Cleanliness", "Guests", "Smoking"]) {
      await expect(cards.first().getByText(label, { exact: true })).toBeVisible();
    }
    await expect(cards.first()).toContainText(/(Strong|Good) match on|Different .* preferences/);

    const text = await page.locator("main").innerText();
    for (const pattern of RAW_ANSWER_PATTERNS) expect(text).not.toMatch(pattern);

    const fits = page.getByTestId("pond-fit-card");
    await expect(fits).toHaveCount(2);
    await expect(fits.filter({ hasText: "Tidewater Westwood" })).toContainText(
      "You lead this pond",
    );
    await expect(fits.filter({ hasText: "women only" })).toContainText(
      "Gender: this pond is women only.",
    );

    await expect(page.getByText("Group score 78 out of 100")).toBeAttached();
  });

  test("applies to a fitting pond and sees Applied on the pond page", async ({ page }) => {
    await seedSession(page, CHLOE);
    await page.goto("/ponds/suggestions");

    const fit = page.getByTestId("pond-fit-card").filter({ hasText: "women only, early risers" });
    await expect(fit).toContainText("Fit score 94 out of 100");
    await fit.getByTestId("apply-button").click();
    await expect(
      page.getByText("Applied to Westwood, women only, early risers", { exact: true }),
    ).toBeVisible();

    await fit.getByRole("link", { name: "View Westwood, women only, early risers" }).click();
    await expect(page).toHaveURL(/\/ponds\/pond_2$/);
    await expect(page.getByTestId("viewer-status")).toHaveText("Applied");
    await expect(page.getByText("Applied. The lead decides next.")).toBeVisible();
    await expect(
      page.getByTestId("member-row").filter({ hasText: "Chloe Dubois (you)" }),
    ).toBeVisible();
  });
});

test.describe("lead lifecycle", () => {
  test("accepts an applicant, locks, ranks and picks a unit, then requests to book", async ({
    page,
  }) => {
    await seedSession(page, ARJUN);
    await page.goto("/ponds/pond_1");
    await expect(page.getByTestId("viewer-status")).toHaveText("You lead this pond");

    const marcus = page.getByTestId("member-row").filter({ hasText: "Marcus J." });
    await expect(marcus).toContainText("Applied");
    await marcus.getByRole("button", { name: "Accept" }).click();
    await expect(marcus).toContainText("Member");
    await expect(page.getByText("3 of 3 accepted")).toBeVisible();

    await page.getByTestId("lock-button").click();
    await expect(page.getByTestId("pond-status")).toHaveText("Locked");

    await page.getByRole("button", { name: "Rank listings for this pond" }).click();
    const ranking = page.getByTestId("ranking");
    await expect(ranking).toContainText("Top 3 of 3 units that fit");
    await expect(ranking.locator("li").first()).toContainText("Roebling");
    await ranking.getByRole("button", { name: "Choose this unit" }).first().click();
    await expect(page.getByText("Roebling", { exact: false }).first()).toBeVisible();

    await page.getByTestId("request-book-button").click();
    await expect(page.getByTestId("pond-status")).toHaveText("Reserved");
    const book = page.getByRole("link", { name: "Continue to booking" });
    await expect(book).toHaveAttribute(
      "href",
      /\/listings\/3-bed-roebling-ave-westwood-parking\/book$/,
    );

    await page.reload();
    await expect(page.getByTestId("pond-status")).toHaveText("Reserved");
  });

  test("leaving a locked pond explains the outcome", async ({ page }) => {
    await seedSession(page, ARJUN);
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "lilypad-demo-ponds-v1",
        JSON.stringify({ statusOverrides: { pond_1: "locked" } }),
      );
    });
    await page.goto("/ponds/pond_1");
    await expect(page.getByTestId("pond-status")).toHaveText("Locked");
    await page.getByTestId("leave-button").click();
    await expect(page.getByTestId("left-outcome")).toContainText(
      "It unlocks and reopens suggestions. Chloe D. becomes lead.",
    );
    await expect(page.getByTestId("pond-status")).toHaveText("Forming");
  });
});

test.describe("start a pond", () => {
  test("creates a local pond and opens it as lead", async ({ page }) => {
    await seedSession(page, ARJUN);
    await page.goto("/ponds/new");
    await page.getByLabel("Pond name").fill("Sawtelle 3-bed, Expo line");
    await expect(page.getByLabel("City")).toContainText("Los Angeles");
    await page.getByRole("button", { name: "Start the pond" }).click();

    await expect(page).toHaveURL(/\/ponds\/pond_user_[0-9a-z]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sawtelle 3-bed, Expo line");
    await expect(page.getByTestId("viewer-status")).toHaveText("You lead this pond");
    await expect(page.getByText("1 of 3 accepted")).toBeVisible();

    await page.getByRole("tab", { name: "Pond chat" }).click();
    await expect(page.getByText("No one else is in the pond yet.")).toBeVisible();

    await page.goto("/ponds");
    await expect(page.getByTestId("your-ponds")).toContainText("Sawtelle 3-bed, Expo line");
  });

  test("preferences form validates and saves to the store", async ({ page }) => {
    await seedSession(page, ARJUN);
    await page.goto("/ponds/preferences");
    const max = page.getByLabel("Budget maximum");
    await expect(max).toHaveValue("2300");
    await max.fill("1000");
    await page.getByRole("button", { name: "Save and see suggestions" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Your maximum must be at least your minimum" }),
    ).toBeVisible();

    await max.fill("2400");
    await page.getByRole("button", { name: "Save and see suggestions" }).click();
    await expect(page).toHaveURL(/\/ponds\/suggestions$/);
    const stored = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem("lilypad-demo-v1") ?? "{}"),
    );
    expect(stored.preferences.budgetMaxCents).toBe(240000);
    expect(stored.preferences.username).toBeUndefined();
  });
});
