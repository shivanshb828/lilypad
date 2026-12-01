import { expect, test } from "@playwright/test";

test.describe("homepage", () => {
  test("renders the hero headline and search", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your summer place");
    await expect(page.getByRole("form", { name: "Search housing" })).toBeVisible();
  });

  test("shows six featured listings that link to detail pages", async ({ page }) => {
    await page.goto("/");
    const cards = page.getByTestId("featured-grid").locator("article");
    await expect(cards).toHaveCount(6);
    const first = cards.first().getByRole("link").first();
    const href = await first.getAttribute("href");
    expect(href).toMatch(/^\/listings\//);
    await first.click();
    await expect(page).toHaveURL(/\/listings\//);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("has no emojis in visible copy", async ({ page }) => {
    await page.goto("/");
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
