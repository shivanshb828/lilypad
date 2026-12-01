import { expect, test, type Page } from "@playwright/test";

const STORAGE_KEY = "lilypad-demo-v1";

const ARJUN = {
  userId: "arjun_mehta",
  email: "arjun.mehta@gatech.edu",
  fullName: "Arjun Mehta",
  role: "tenant",
  isEduVerified: true,
  isInternVerified: false,
  companySlug: "tidewater-analytics",
  universitySlug: "georgia-tech",
};

const CONFIRMED_BOOKING = {
  id: "bk_e2e_confirmed",
  listingSlug: "sunny-3-bed-kelton-ave-westwood",
  pondId: null,
  status: "confirmed",
  checkIn: "2027-06-12",
  checkOut: "2027-08-27",
  monthlyRentCents: 660000,
  depositCents: 330000,
  platformFeeCents: 39600,
  stipendAppliedCents: 0,
  chargedCents: 1029600,
  createdAt: "2027-05-01T00:00:00.000Z",
  paidAt: "2027-05-02T00:00:00.000Z",
  moveInConfirmedAt: null,
};

async function seed(page: Page, state: Record<string, unknown>) {
  await page.addInitScript(
    ({ key, value }) => {
      if (!window.localStorage.getItem(key))
        window.localStorage.setItem(key, JSON.stringify(value));
    },
    { key: STORAGE_KEY, value: state },
  );
}

test.describe("tenant dashboard", () => {
  test("shows empty states and verification for a tenant with nothing yet", async ({ page }) => {
    await seed(page, { session: ARJUN });
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Hello, Arjun." })).toBeVisible();
    await expect(page.getByText("You have not requested a place yet.")).toBeVisible();
    await expect(page.locator("#main").getByRole("link", { name: "Find housing" })).toHaveAttribute(
      "href",
      "/search",
    );
    await expect(page.getByText("Nothing saved yet.")).toBeVisible();
    await expect(page.getByText("Tidewater Analytics invite")).toBeVisible();

    await page.getByRole("button", { name: "Upload offer letter" }).click();
    const dialog = page.getByRole("dialog", { name: "Upload your offer letter" });
    await dialog.getByRole("button", { name: "Send for review" }).click();
    await expect(dialog.getByText("Choose a PDF or image of your offer letter")).toBeVisible();
    await dialog.getByLabel("Offer letter").setInputFiles({
      name: "offer.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4"),
    });
    await dialog.getByRole("button", { name: "Send for review" }).click();
    await expect(
      page.getByText("An admin reviews within 2 business days and emails you either way.", {
        exact: true,
      }),
    ).toBeVisible();
  });

  test("confirms move-in on a held booking and the status changes", async ({ page }) => {
    test.setTimeout(90_000);
    await seed(page, {
      session: ARJUN,
      bookings: [CONFIRMED_BOOKING],
      savedSlugs: ["private-room-gayley-ave-westwood"],
    });
    await page.goto("/dashboard");

    await expect(
      page.getByRole("heading", { name: "Moved in, Arjun? Confirm below." }),
    ).toBeVisible();
    const booking = page.getByTestId("booking");
    await expect(booking).toHaveAttribute("data-status", "confirmed");
    await expect(booking.getByText("Paid and held")).toBeVisible();
    await expect(booking.getByText("$10,296.00")).toBeVisible();
    const timeline = booking.getByRole("list", { name: "Payment protection timeline" });
    await expect(timeline.getByRole("listitem").nth(1)).toHaveAttribute("aria-current", "step");
    await expect(timeline.getByText("Released to host on 2027-06-14")).toBeVisible();

    // Rent schedule lists the first month as paid and later months scheduled.
    await expect(page.getByRole("region", { name: /Rent schedule for/ })).toBeVisible();
    await expect(page.getByText("2027-07-09")).toBeVisible();

    await booking.getByRole("button", { name: "Confirm move-in" }).click();
    await expect(page.getByText("Funds released to your host", { exact: true })).toBeVisible();
    await expect(booking).toHaveAttribute("data-status", "active");
    await expect(booking.getByText("Moved in", { exact: true })).toBeVisible();
    await expect(booking.getByRole("button", { name: "Confirm move-in" })).toHaveCount(0);
    await expect(timeline.getByRole("listitem").nth(2)).not.toHaveAttribute("aria-current", "step");

    // Saved listings render as cards.
    await expect(
      page.getByRole("heading", { name: "Private room on Gayley Ave, across from campus" }),
    ).toBeVisible();

    // The dispute modal validates and then toasts.
    await booking.getByRole("button", { name: "Open a dispute" }).click();
    const dialog = page.getByRole("dialog", { name: "Open a dispute" });
    await dialog.getByRole("button", { name: "Submit dispute" }).click();
    await expect(dialog.getByText("Pick a reason")).toBeVisible();
    await dialog.getByRole("radio", { name: "The place is not as listed" }).click();
    await dialog
      .getByLabel("What happened")
      .fill("The second bedroom is being used for storage and is locked.");
    await dialog.getByRole("button", { name: "Submit dispute" }).click();
    await expect(page.getByText("Dispute opened", { exact: true })).toBeVisible();
    await expect(dialog).toBeHidden();
  });

  test("hosts are redirected to sign in with the tenant role", async ({ page }) => {
    await seed(page, { session: { ...ARJUN, role: "host" } });
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: "This page is for tenant accounts." }),
    ).toBeVisible();
  });
});
