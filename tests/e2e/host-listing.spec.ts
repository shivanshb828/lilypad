import { expect, test, type Page } from "@playwright/test";
import { addMonths, format, setDate } from "date-fns";

const STORAGE_KEY = "lilypad-demo-v1";

const MAYA = {
  userId: "maya_chen",
  email: "maya.chen@ucla.edu",
  fullName: "Maya Chen",
  role: "host",
  isEduVerified: true,
  isInternVerified: false,
  companySlug: null,
  universitySlug: "ucla",
};

const ABIGAIL = {
  ...MAYA,
  userId: "abigail_hsu",
  email: "abigail.hsu@ucla.edu",
  fullName: "Abigail Hsu",
};

/**
 * /login is not built yet, so each test seeds the session directly in
 * localStorage before the first navigation.
 */
async function signInAsMaya(page: Page) {
  await signInAs(page, MAYA);
}

async function signInAs(page: Page, user: typeof MAYA) {
  await page.addInitScript(
    ({ key, session }) => {
      if (!window.localStorage.getItem(key)) {
        window.localStorage.setItem(key, JSON.stringify({ session }));
      }
    },
    { key: STORAGE_KEY, session: user },
  );
}

/**
 * Click a day in the range picker, opening it if needed and paging forward
 * until the month is shown. The picker closes itself after a complete range,
 * and react-day-picker treats a single click as a one-day range, so each day
 * is picked in its own open/close cycle.
 */
async function pickDay(page: Page, iso: string) {
  const trigger = page.getByLabel("Available dates");
  if (!(await page.getByRole("grid").first().isVisible())) await trigger.click();
  await expect(page.getByRole("grid").first()).toBeVisible();
  const cell = page.locator(`[data-day="${iso}"]:not([data-outside]) button`);
  for (let i = 0; i < 30; i += 1) {
    if (await cell.count()) break;
    await page.getByRole("button", { name: "Go to the Next Month" }).click();
  }
  await cell.click();
}

const TITLE = "Quiet 2-bed on Midvale Ave, 10 min walk to UCLA";

test.describe("host listing flow", () => {
  test("landing page explains fees and payout timing", async ({ page }) => {
    await page.goto("/host");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Cover your rent with");
    await expect(
      page.getByRole("heading", { name: "Nothing to list. Nothing per booking." }),
    ).toBeVisible();
    await expect(page.getByText("The tenant pays a 6% fee on each rent payment.")).toBeVisible();
    const faq = page.getByText("What if the tenant cancels?");
    await faq.click();
    await expect(page.getByText(/keep the deposit/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Start your listing" })).toHaveAttribute(
      "href",
      "/host/listings/new",
    );
  });

  test("signed-out visitors are asked to sign in", async ({ page }) => {
    await page.goto("/host/listings/new");
    await expect(page.getByRole("heading", { name: "Sign in to continue." })).toBeVisible();
    await expect(page.locator("#main").getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      /\/login\?next=%2Fhost%2Flistings%2Fnew&role=host/,
    );
  });

  test("creates a listing through every step, then pauses and deletes it", async ({ page }) => {
    test.setTimeout(120_000);
    await signInAsMaya(page);
    await page.goto("/host/listings/new");

    // Step 1: Basics. Validation blocks an empty step.
    await expect(page.getByRole("heading", { name: "What are you listing?" })).toBeVisible();
    await page.getByRole("button", { name: "Next: Location" }).click();
    await expect(page.getByText("Title needs at least 10 characters")).toBeVisible();
    await page.getByLabel("Title").fill("SHOUTING TITLE FOR A PLACE");
    await page.getByRole("button", { name: "Next: Location" }).click();
    await expect(page.getByText("No all-caps titles")).toBeVisible();
    await page.getByLabel("Title").fill(TITLE);
    await page
      .getByLabel("Description")
      .fill(
        "Second-floor two-bedroom with a bright living room, full kitchen, and in-unit laundry. Each room has a queen bed and a desk. I am home for the summer.",
      );
    await page.getByRole("button", { name: "Next: Location" }).click();

    // Step 2: Location
    await expect(page.getByRole("heading", { name: "Where is it?" })).toBeVisible();
    await page.getByLabel("City").click();
    await page.getByRole("option", { name: "Los Angeles, CA" }).click();
    await page.getByLabel("Neighborhood").fill("Westwood");
    await page.getByLabel("Street address").fill("1040 Midvale Ave");
    await page.getByLabel("ZIP code").fill("90024");
    await page.getByRole("button", { name: "Next: Unit" }).click();

    // Step 3: Unit
    await expect(page.getByRole("heading", { name: "The unit" })).toBeVisible();
    await page.getByRole("radio", { name: "Entire place" }).click();
    await page.getByLabel("Bedrooms").fill("2");
    await page.getByLabel("Bathrooms").fill("1.5");
    await page.getByLabel("Beds available").fill("2");
    await page.getByLabel("Max people").fill("2");
    await page.getByRole("button", { name: "Next: Pricing and dates" }).click();

    // Step 4: Pricing and dates
    await expect(page.getByRole("heading", { name: "Price and dates" })).toBeVisible();
    await page.getByLabel("Your current rent").fill("3200");
    await page.getByLabel("Monthly sublet price").fill("2600");
    await expect(page.getByText("19% below your current rent", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Deposit")).toHaveValue("2600");

    const today = new Date();
    const from = setDate(addMonths(today, 2), 10);
    const to = setDate(addMonths(today, 4), 20);
    await pickDay(page, format(from, "yyyy-MM-dd"));
    await pickDay(page, format(to, "yyyy-MM-dd"));
    await expect(page.getByLabel("Available dates")).toContainText(format(to, "MMM d, yyyy"));
    await page.getByRole("button", { name: "Next: Photos" }).click();

    // Step 5: Photos, needs three.
    await expect(page.getByRole("heading", { name: "Photos" })).toBeVisible();
    const photos = page.getByTestId("photo-grid").getByRole("button", { pressed: false });
    await photos.nth(0).click();
    await page.getByRole("button", { name: "Next: Rules" }).click();
    await expect(page.getByText("Pick at least 3 photos")).toBeVisible();
    await photos.nth(0).click();
    await photos.nth(0).click();
    await expect(page.getByText("3 of 6 selected")).toBeVisible();
    await page.getByRole("button", { name: "Make cover" }).first().click();
    await page.getByRole("button", { name: "Next: Rules" }).click();

    // Step 6: Rules
    await expect(page.getByRole("heading", { name: "Rules and amenities" })).toBeVisible();
    await page.getByRole("radio", { name: "Anyone" }).click();
    await page.getByLabel("House rules").fill("No smoking inside. Quiet after 11pm on weeknights.");
    await page.getByText("Open to groups (ponds)").click();
    await page.getByText("Wi-Fi included").click();
    await page.getByText("Desk and chair").click();
    await page.getByRole("button", { name: "Next: Review" }).click();

    // Step 7: Review shows the card preview and the summary, and requires the lease attestation.
    await expect(page.getByRole("heading", { name: "Review and publish" })).toBeVisible();
    await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();
    await expect(page.getByText("$2,600/mo, down from $3,200")).toBeVisible();
    await expect(page.getByText("Wi-Fi included, Desk and chair")).toBeVisible();
    await page.getByRole("button", { name: "Publish listing" }).click();
    await expect(
      page.getByText("Confirm you are allowed to sublet before publishing"),
    ).toBeVisible();
    await page.getByText("I have my landlord's permission to sublet").click();
    const publish = page.getByRole("button", { name: "Publish listing" });
    await expect(publish).toBeEnabled();
    await publish.click({ force: true });

    // Dashboard: the new listing is first, active, and can be paused then deleted.
    await expect(page).toHaveURL(/\/host\/dashboard$/, { timeout: 20_000 });
    await expect(page.getByText("Listing published", { exact: true })).toBeVisible();
    const row = page.getByTestId("host-listing-row").filter({ hasText: TITLE });
    await expect(row).toBeVisible();
    await expect(row.getByText("Active", { exact: true })).toBeVisible();

    await row.getByRole("button", { name: `Pause ${TITLE}` }).click();
    await expect(row.getByText("Paused", { exact: true })).toBeVisible();
    await expect(row.getByRole("button", { name: `Resume ${TITLE}` })).toBeVisible();

    await row.getByRole("button", { name: `Delete ${TITLE}` }).click();
    const dialog = page.getByRole("dialog", { name: "Delete this listing?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete listing" }).click();
    await expect(row).toHaveCount(0);
    await expect(page.getByText("Listing deleted", { exact: true })).toBeVisible();

    // The seed listings for Maya are still there and the store is clean.
    await expect(page.getByTestId("host-listing-row").first()).toBeVisible();
    const stored = await page.evaluate(
      (key) => JSON.parse(window.localStorage.getItem(key) ?? "{}"),
      STORAGE_KEY,
    );
    expect(stored.createdListings).toEqual([]);
  });

  test("requests tab accepts a request and the payout ledger fills in", async ({ page }) => {
    await signInAsMaya(page);
    await page.goto("/host/dashboard");
    await page.getByRole("tab", { name: /Requests/ }).click();
    const requests = page.getByTestId("host-request");
    await expect(requests).toHaveCount(2);
    const first = requests.first();
    const name = (await first.locator("p.font-medium").first().textContent()) ?? "";
    await first.getByRole("button", { name: /^Accept/ }).click();
    await expect(page.getByText(`Accepted ${name}`, { exact: true })).toBeVisible();
    await expect(first.getByText("Accepted, awaiting payment")).toBeVisible();

    await page.getByRole("tab", { name: "Payouts" }).click();
    await expect(page.getByText("Awaiting tenant payment").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Set up payouts with Stripe" })).toBeDisabled();
  });

  test("edits a seed listing and the dashboard shows the edited copy", async ({ page }) => {
    test.setTimeout(90_000);
    await signInAs(page, ABIGAIL);
    await page.goto("/host/listings/sunny-3-bed-kelton-ave-westwood/edit");
    await expect(page.getByLabel("Title")).toHaveValue(
      "Sunny 3-bed on Kelton Ave, 8 min walk to UCLA",
    );
    await page.getByLabel("Title").fill("Sunny 3-bed on Kelton Ave, 7 min walk to UCLA");
    for (const next of ["Location", "Unit", "Pricing and dates", "Photos", "Rules", "Review"]) {
      await page.getByRole("button", { name: `Next: ${next}` }).click();
    }
    await expect(page.getByRole("heading", { name: "Review and publish" })).toBeVisible();
    // The dashboard is prefetched, so the push and its page-wipe transition start
    // immediately after the click; skip the post-click hit-target retry.
    const save = page.getByRole("button", { name: "Save changes" });
    await expect(save).toBeEnabled();
    await save.click({ force: true });
    await expect(page).toHaveURL(/\/host\/dashboard$/, { timeout: 20_000 });
    await expect(
      page.getByRole("link", {
        name: "Sunny 3-bed on Kelton Ave, 7 min walk to UCLA",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", {
        name: "Sunny 3-bed on Kelton Ave, 8 min walk to UCLA",
        exact: true,
      }),
    ).toHaveCount(0);
  });
});
