import { expect, test, type Page } from "@playwright/test";
import { SEED_LISTINGS } from "../../db/seed/data/listings";

const EMPLOYER_STATE = {
  session: {
    userId: "anita_desai",
    email: "anita.desai@northwindrobotics.example.com",
    fullName: "Anita Desai",
    role: "employer_admin",
    isEduVerified: false,
    isInternVerified: false,
    companySlug: "northwind-robotics",
    universitySlug: null,
  },
};

async function seedEmployerSession(page: Page) {
  // Only seed when the key is absent so a reload keeps what the test added.
  await page.addInitScript((state) => {
    if (!window.localStorage.getItem("lilypad-demo-v1")) {
      window.localStorage.setItem("lilypad-demo-v1", JSON.stringify(state));
    }
  }, EMPLOYER_STATE);
}

test.describe("employer dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await seedEmployerSession(page);
  });

  test("shows aggregate stats for the seed company and never a street address", async ({
    page,
  }) => {
    await page.goto("/employer");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Northwind Robotics");
    const stats = page.getByTestId("employer-stats");
    await expect(stats).toContainText("Interns invited");
    await expect(stats).toContainText("6");
    await expect(stats).toContainText("Stipend pledged");
    await expect(page.getByTestId("placement-bars")).toContainText("Housed");

    const text = await page.locator("body").innerText();
    for (const listing of SEED_LISTINGS) {
      expect(text, `found address ${listing.addressLine1}`).not.toContain(listing.addressLine1);
    }
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  test("adds two interns through the modal and the invite count grows", async ({ page }) => {
    await page.goto("/employer");
    const rows = page.getByTestId("invites-table").locator("tbody tr");
    await expect(rows).toHaveCount(6);

    await page.getByRole("button", { name: "Add interns" }).click();
    const dialog = page.getByRole("dialog", { name: "Add interns" });
    await expect(dialog).toBeVisible();
    await dialog
      .getByLabel("Emails or CSV")
      .fill("new.intern@mit.edu, second.intern@gatech.edu\nnot-an-email");
    await expect(dialog.getByRole("status")).toContainText("2 ready to invite");
    await expect(dialog.getByRole("status")).toContainText("1 not an email");
    await dialog.getByRole("button", { name: "Add 2 interns" }).click();

    await expect(dialog).toBeHidden();
    await expect(rows).toHaveCount(8);
    await expect(page.getByTestId("employer-stats")).toContainText("8");
    await expect(page.getByText("2 interns invited", { exact: true })).toBeVisible();

    // Survives a reload: the store is persisted to localStorage.
    await page.reload();
    await expect(page.getByTestId("invites-table").locator("tbody tr")).toHaveCount(8);
  });

  test("an invite link can be accepted and lands on the tenant dashboard", async ({ page }) => {
    await page.goto("/employer");
    const link = page.getByTestId("example-invite-link");
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^\/invite\/[0-9A-Z]{10}$/);
    await link.click();

    await expect(page).toHaveURL(/\/invite\/[0-9A-Z]{10}$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Northwind Robotics");
    await expect(page.getByText("Housing stipend")).toBeVisible();
    await page.getByRole("button", { name: "Accept and verify" }).click();

    // The URL changes once the dashboard route responds; allow for a cold compile in dev.
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
    const stored = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem("lilypad-demo-v1") ?? "{}"),
    );
    expect(stored.session.role).toBe("tenant");
    expect(stored.session.isInternVerified).toBe(true);
    expect(stored.session.companySlug).toBe("northwind-robotics");
  });

  test("an unknown invite code shows a plain not-found state", async ({ page }) => {
    await page.goto("/invite/ZZZZZZZZZZ");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("does not work");
    await expect(page.getByRole("link", { name: "Verify with a .edu email" })).toBeVisible();
  });

  test("report tab downloads a two-column CSV with no emails", async ({ page }) => {
    await page.goto("/employer");
    await page.getByRole("tab", { name: "Report" }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export aggregate CSV" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("lilypad-northwind-robotics-placement.csv");
    const path = await download.path();
    const fs = await import("node:fs/promises");
    const csv = await fs.readFile(path, "utf8");
    expect(csv.split("\n")[0]).toBe("status,count");
    expect(csv).not.toContain("@");
  });
});

test.describe("employer marketing and sign-up", () => {
  test("landing page has the hero, privacy section, and sample numbers", async ({ page }) => {
    await page.goto("/employers");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("verified before day one");
    await expect(page.getByText("You never see")).toBeVisible();
    await expect(page.getByText("No platform fee for employers in the pilot")).toBeVisible();
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(text).not.toMatch(/!/);
  });

  test("sign-up detects a seed company by domain and signs in as employer admin", async ({
    page,
  }) => {
    await page.goto("/employers/signup");
    // Retry the fill until the domain detection shows: under a loaded parallel run a fill that
    // lands as the form first mounts can reach the DOM without React seeing it.
    await expect(async () => {
      await page.getByLabel("Work email").fill("new.recruiter@northwindrobotics.example.com");
      await expect(
        page.getByRole("link", { name: "Sign in to the existing Northwind Robotics account" }),
      ).toBeVisible({ timeout: 1_500 });
    }).toPass({ timeout: 20_000 });
    await page
      .getByRole("button", { name: /Use .*Northwind Robotics.* as the company name/ })
      .click();
    await expect(page.getByLabel("Company name")).toHaveValue("Northwind Robotics");

    await page.getByLabel("Website").fill("northwindrobotics.example.com");
    // The open listbox can extend below the viewport on short screens, so select by keyboard:
    // focus the option and press Enter instead of clicking a point that may be off-screen.
    const city = page.getByLabel("HQ city");
    await city.focus();
    await page.keyboard.press("Enter");
    const sanJose = page.getByRole("option", { name: "San Jose" });
    await expect(sanJose).toBeVisible();
    await sanJose.focus();
    await page.keyboard.press("Enter");
    await expect(city).toContainText("San Jose");
    const dates = page.getByLabel("Program dates");
    await dates.click();
    const grid = page.getByRole("grid");
    await grid.locator("button:not([disabled])").first().click();
    // react-day-picker sets from and to on the first click, which closes the popover.
    if ((await dates.getAttribute("aria-expanded")) !== "true") await dates.click();
    // The end date comes from the following month so it is always after the start.
    await page.getByRole("button", { name: "Go to the Next Month" }).click();
    await grid.locator("button:not([disabled])").last().click();
    await page.getByLabel("Expected intern count").fill("40");
    await page.getByLabel("Default stipend per intern").fill("1500");

    await page.getByRole("button", { name: "Create employer account" }).click();
    await expect(page).toHaveURL(/\/employer$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Northwind Robotics");
  });

  test("sign-up rejects a free-mail address", async ({ page }) => {
    await page.goto("/employers/signup");
    await page.getByLabel("Company name").fill("Acme Labs");
    await page.getByLabel("Work email").fill("jane@gmail.com");
    await page.getByRole("button", { name: "Create employer account" }).click();
    await expect(page.getByText("Use your work email", { exact: true })).toBeVisible();
  });
});
