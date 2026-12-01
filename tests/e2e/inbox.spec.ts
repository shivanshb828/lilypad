import { expect, test, type Page } from "@playwright/test";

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

async function signInAsArjun(page: Page) {
  await page.goto("/login");
  await fillEmail(page, "arjun.mehta@gatech.edu", /Georgia Tech/);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("Six-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify code" }).click();
  await page.getByRole("radio", { name: "I'm looking for housing" }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.describe("inbox", () => {
  test("requires a session", async ({ page }) => {
    await page.goto("/inbox");
    await expect(page.getByText("Sign in to continue.")).toBeVisible();
  });

  test("send a message and see the host reply", async ({ page }) => {
    await signInAsArjun(page);
    await page.goto("/inbox");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Inbox");
    await expect(page.getByText("2 conversations")).toBeVisible();

    const log = page.getByRole("log");
    await expect(log).toContainText("Available from June 10");
    const hostBefore = await log.locator("li[data-from=host]").count();

    await page.getByLabel("Message Diego").fill("Is parking included with the room?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(log.locator("li[data-from=you]").last()).toContainText(
      "Is parking included with the room?",
    );
    await expect(log.locator("li[data-from=host]")).toHaveCount(hostBefore + 1, {
      timeout: 6_000,
    });
    const reply = (await log.locator("li[data-from=host]").last().locator("p").textContent()) ?? "";
    expect(reply.length).toBeGreaterThan(20);

    // The thread list preview reflects the latest message.
    await expect(page.getByRole("region", { name: "Conversations" })).toContainText(
      reply.slice(0, 40),
    );
  });

  test("?listing= opens a new thread for that listing", async ({ page }) => {
    await signInAsArjun(page);
    await page.goto("/inbox?listing=2-bed-landfair-ave-westwood-balcony");
    await expect(page.getByText("3 conversations")).toBeVisible();
    await expect(page.getByText("Say hello to Priya")).toBeVisible();
    await page
      .getByLabel("Message Priya")
      .fill("Hi Priya, is the balcony shaded in the afternoon?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("log").locator("li[data-from=host]").first()).toContainText(
      "Hi, Priya here.",
      { timeout: 6_000 },
    );

    // Reloading keeps the thread because messages persist in this browser.
    await page.reload();
    await expect(page.getByText("3 conversations")).toBeVisible();
  });

  test("block and report open dialogs and confirm with a toast", async ({ page }) => {
    await signInAsArjun(page);
    await page.goto("/inbox");
    await page.getByRole("button", { name: "Block" }).click();
    await expect(page.getByRole("dialog", { name: /Block Diego/ })).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Block" }).click();
    await expect(page.getByText("Diego blocked", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Report" }).click();
    await expect(page.getByRole("dialog", { name: "Report this conversation" })).toBeVisible();
    await page.getByRole("button", { name: "Send report" }).click();
    await expect(page.getByText("Report sent", { exact: true })).toBeVisible();
  });
});

test.describe("inbox on a phone", () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test("shows the list, then the thread with a back link", async ({ page }) => {
    await signInAsArjun(page);
    await page.goto("/inbox");
    await expect(page.getByRole("region", { name: "Conversations" })).toBeVisible();
    await expect(page.getByRole("log")).toBeHidden();
    await page.getByRole("button", { name: /Diego Ramirez/ }).click();
    await expect(page.getByRole("log")).toBeVisible();
    await page.getByRole("button", { name: "All messages" }).click();
    await expect(page.getByRole("region", { name: "Conversations" })).toBeVisible();
  });
});
