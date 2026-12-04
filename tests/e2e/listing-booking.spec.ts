import { expect, test, type Page } from "@playwright/test";

const SLUG = "sunny-3-bed-kelton-ave-westwood";

/**
 * Fill the email once the form is hydrated. Before hydration React resets the
 * input, so the live detection text is the signal that typing will stick.
 */
async function fillEmail(page: Page, value: string, expectDetection: RegExp) {
  await expect(async () => {
    await page.getByLabel("Email").fill(value);
    await expect(page.getByTestId("email-detection")).toContainText(expectDetection, {
      timeout: 1_500,
    });
  }).toPass({ timeout: 20_000 });
}

/** The panel wrapper drops aria-busy once the store has hydrated; interact only after that. */
async function listingReady(page: Page) {
  await expect(
    page.locator('div[aria-busy="false"]').filter({ has: page.getByTestId("booking-panel") }),
  ).toBeVisible();
}

async function signInAsArjun(page: Page) {
  await page.goto("/login");
  await fillEmail(page, "arjun.mehta@gatech.edu", /Georgia Tech/);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("Six-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify code" }).click();
  await page.getByRole("radio", { name: "I'm looking for housing" }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

test.describe("listing and booking", () => {
  test.setTimeout(60_000);

  test("listing page shows the estimate, masked map, and similar places", async ({ page }) => {
    await page.goto(`/listings/${SLUG}`);
    await listingReady(page);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Sunny 3-bed on Kelton");
    const panel = page.getByTestId("booking-panel").filter({ visible: true });
    await expect(panel).toContainText("First month's rent");
    await expect(panel).toContainText("Lilypad fee");
    await expect(panel).toContainText("$396.00"); // 6% of 6,600
    await expect(panel).toContainText("Due today");
    await expect(panel).toContainText("$10,296.00"); // + 3,300 deposit
    await expect(panel).not.toContainText("stipend");
    // Scope to #main: while the streamed segment is being revealed, React briefly keeps a
    // hidden copy (`<div hidden id="S:0">`) at the end of <body>, so page-wide text matches twice.
    const main = page.locator("#main");
    await expect(main.getByText("Exact address shown after the host accepts")).toBeVisible();
    await expect(main.getByRole("region", { name: /Map of Westwood/ })).toBeVisible();
    await expect(main.getByRole("heading", { name: "More in Los Angeles" })).toBeVisible();
    await expect(main.getByText("Hosted by Abigail")).toBeVisible();
    await expect(main.getByText("Verified student").first()).toBeVisible();

    await page.getByRole("button", { name: "Show all photos" }).click();
    await expect(page.getByRole("dialog", { name: "All photos" })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Report listing" }).click();
    await page.getByRole("radio", { name: "Photos or details are misleading" }).check();
    await page.getByRole("button", { name: "Send report" }).click();
    await expect(page.getByText("Report sent", { exact: true })).toBeVisible();
  });

  test("signed-in intern sees the stipend and can book with the test card", async ({ page }) => {
    await signInAsArjun(page);
    await page.goto(`/listings/${SLUG}`);
    await listingReady(page);
    const panel = page.getByTestId("booking-panel").filter({ visible: true });
    await expect(panel).toContainText("Employer stipend applied");
    await expect(panel).toContainText("-$1,500.00");

    await panel.getByRole("link", { name: "Request to book" }).click();
    await expect(page).toHaveURL(
      new RegExp(`/listings/${SLUG}/book\\?from=2027-06-12&to=2027-09-10`),
      { timeout: 20_000 },
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Request to book");
    await expect(page.getByText("Arjun Mehta").first()).toBeVisible();
    await page.getByRole("button", { name: "Continue to payment" }).click();

    await expect(page.getByRole("heading", { name: "Later months" })).toBeVisible();
    await expect(page.getByText("Lilypad holds the deposit and first month")).toBeVisible();
    await page.getByLabel("Card number").fill("4242424242424242");
    await expect(page.getByLabel("Card number")).toHaveValue("4242 4242 4242 4242");
    await page.getByLabel("Expiry").fill("1239");
    await page.getByLabel("CVC").fill("123");
    await page.getByRole("button", { name: /^Pay \$8,796\.00/ }).click();

    const confirmation = page.getByTestId("booking-confirmation");
    await expect(confirmation).toBeVisible();
    await expect(page.getByTestId("booking-id")).toHaveText(/^bk_/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Request sent");
    await expect(confirmation.getByRole("link", { name: "Go to your dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
  });

  test("a wrong card number is declined", async ({ page }) => {
    await signInAsArjun(page);
    await page.goto(`/listings/${SLUG}/book`);
    await page.getByRole("button", { name: "Continue to payment" }).click();
    await page.getByLabel("Card number").fill("4000000000000002");
    await page.getByLabel("Expiry").fill("1239");
    await page.getByLabel("CVC").fill("123");
    await page.getByRole("button", { name: /^Pay/ }).click();
    await expect(page.locator('p[role="alert"]')).toContainText("declined");
    await expect(page.getByTestId("booking-confirmation")).toHaveCount(0);
  });

  test("checkout is gated to tenants", async ({ page }) => {
    await page.goto(`/listings/${SLUG}/book`);
    await expect(page.getByText("Sign in to continue.")).toBeVisible();
    await expect(page.locator("#main").getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      `/login?next=${encodeURIComponent(`/listings/${SLUG}/book`)}&role=tenant`,
    );
  });

  test("save toggles and shows up on the saved page", async ({ page }) => {
    await signInAsArjun(page);
    await page.goto(`/listings/${SLUG}`);
    await listingReady(page);
    const save = page
      .getByTestId("booking-panel")
      .filter({ visible: true })
      .getByRole("button", { name: /^Save/ });
    await save.click();
    await expect(save).toContainText("Saved");
    await page.goto("/saved");
    await expect(page.getByTestId("saved-grid").locator("article")).toHaveCount(1);
    await page.goto(`/listings/${SLUG}`);
    await listingReady(page);
    await page
      .getByTestId("booking-panel")
      .filter({ visible: true })
      .getByRole("button", { name: /^Saved/ })
      .click();
    await page.goto("/saved");
    await expect(page.getByText("Nothing saved yet.")).toBeVisible();
  });
});
