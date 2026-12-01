import { expect, test } from "@playwright/test";

test("ui gallery: modal is keyboard accessible", async ({ page }) => {
  await page.goto("/dev/ui");
  await page.getByRole("button", { name: "Open modal" }).click();
  const dialog = page.getByRole("dialog", { name: "Confirm move-in" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("ui gallery: toast announces", async ({ page }) => {
  await page.goto("/dev/ui");
  await page.getByRole("button", { name: "Show toast" }).click();
  await expect(page.getByText("Listing added to your saved list.", { exact: true })).toBeVisible();
});
