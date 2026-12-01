import { expect, test, type Page } from "@playwright/test";

const LA = "/search?city=los-angeles";

/** The grid briefly exists twice right after navigation (old and new view); only the visible one counts. */
function grid(page: Page) {
  return page.getByTestId("results-grid").filter({ visible: true });
}

async function resultCount(page: Page) {
  return grid(page).locator("article").count();
}

/** The results section drops aria-busy once the client has hydrated; interact only after that. */
async function searchReady(page: Page) {
  await expect(page.locator('section[aria-busy="false"]')).toBeAttached();
}

/**
 * A filter control by label, scoped to the visible copy: on phones the inline
 * desktop controls are still in the DOM (display: none) next to the sheet's.
 */
function control(page: Page, label: string) {
  return page.getByLabel(label).filter({ visible: true });
}

/** On phones the filters live in a sheet; on desktop they are inline. */
async function openFilters(page: Page) {
  if ((await control(page, "Maximum monthly price in dollars").count()) > 0) return;
  await page.getByRole("button", { name: /^Filters/ }).click();
  await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
}

async function closeFilters(page: Page) {
  const dialog = page.getByRole("dialog", { name: "Filters" });
  if (await dialog.isVisible()) {
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
}

/** On phones the map sits behind the "Show map" toggle. */
async function showMap(page: Page) {
  const map = page.getByRole("region", { name: /Map of listings/ });
  if (!(await map.isVisible())) await page.getByRole("button", { name: "Show map" }).click();
  await expect(map).toBeVisible();
  return map;
}

test.describe("search", () => {
  test("filter by city and max price changes the result count", async ({ page }) => {
    await page.goto(LA);
    await searchReady(page);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "places in Westwood, Los Angeles",
    );
    const before = await resultCount(page);
    expect(before).toBeGreaterThan(5);

    await openFilters(page);
    const max = control(page, "Maximum monthly price in dollars");
    await max.fill("2000");
    await max.press("Enter");
    await expect(page).toHaveURL(/max=200000/, { timeout: 15_000 });
    await closeFilters(page);
    await expect(page.getByRole("heading", { level: 1 })).not.toContainText(`${before} places`);
    const after = await resultCount(page);
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(before);

    // Every remaining price is at or under the cap.
    const prices = await grid(page)
      .locator("article")
      .evaluateAll((els) =>
        els.map((el) =>
          Number((el.textContent?.match(/\$([\d,]+)/)?.[1] ?? "0").replace(/,/g, "")),
        ),
      );
    expect(prices.every((p) => p <= 2000)).toBe(true);

    // Switching city changes the heading and the count.
    await openFilters(page);
    await control(page, "City").click();
    await page.getByRole("option", { name: "Berkeley" }).click();
    await expect(page).toHaveURL(/city=berkeley/, { timeout: 15_000 });
    await closeFilters(page);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("in Berkeley");

    // Clear filters keeps the city only.
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/search$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("across");
  });

  test("sort by price orders ascending", async ({ page }) => {
    await page.goto(`${LA}&sort=price_asc`);
    await searchReady(page);
    await expect(grid(page).locator("article").first()).toBeVisible();
    const prices = await grid(page)
      .locator("article")
      .evaluateAll((els) =>
        els.map((el) =>
          Number((el.textContent?.match(/\$([\d,]+)/)?.[1] ?? "0").replace(/,/g, "")),
        ),
      );
    expect(prices.length).toBeGreaterThan(5);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));

    await openFilters(page);
    await control(page, "Sort results").click();
    await page.getByRole("option", { name: "Price, high to low" }).click();
    await expect(page).toHaveURL(/sort=price_desc/, { timeout: 15_000 });
    await closeFilters(page);
    const desc = await grid(page)
      .locator("article")
      .evaluateAll((els) =>
        els.map((el) =>
          Number((el.textContent?.match(/\$([\d,]+)/)?.[1] ?? "0").replace(/,/g, "")),
        ),
      );
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
  });

  test("empty state and clear filters", async ({ page }) => {
    await page.goto(`${LA}&max=10000`);
    await searchReady(page);
    await expect(
      page.getByText("Nothing fits these filters yet.").filter({ visible: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/search\?city=los-angeles$/);
    expect(await resultCount(page)).toBeGreaterThan(5);
  });

  test("map pins are buttons and selecting one highlights its card", async ({ page }) => {
    await page.goto(LA);
    await searchReady(page);
    await showMap(page);
    const pin = page.getByTestId("map-pin").filter({ visible: true }).first();
    await expect(pin).toBeVisible({ timeout: 20_000 });
    const slug = await pin.getAttribute("data-slug");
    await pin.click();
    await expect(page.locator(`li[data-slug="${slug}"]`)).toHaveClass(/bg-pad-mist/);
    await expect(page.getByTestId("in-view-count")).toContainText(/\d+ listings? in view/);
  });

  test("keyboard users can reach results without the map", async ({ page }) => {
    await page.goto(LA);
    await searchReady(page);
    const firstLink = grid(page).locator("article a").first();
    await firstLink.focus();
    await expect(firstLink).toBeFocused();
    const li = grid(page).locator("li").first();
    await expect(li).toHaveClass(/bg-pad-mist/);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/listings\//, { timeout: 20_000 });
  });
});

test.describe("search on a phone", () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test("map toggle swaps list and map", async ({ page }) => {
    await page.goto(LA);
    await searchReady(page);
    await expect(grid(page)).toBeVisible();
    await expect(page.getByTestId("mobile-map")).toHaveCount(0);

    await page.getByRole("button", { name: "Show map" }).click();
    await expect(page.getByTestId("mobile-map")).toBeVisible();
    await expect(grid(page)).toBeHidden();

    await page.getByRole("button", { name: "Show list" }).click();
    await expect(page.getByTestId("mobile-map")).toHaveCount(0);
    await expect(grid(page)).toBeVisible();

    // Filters open in a sheet on small screens.
    await page.getByRole("button", { name: /^Filters/ }).click();
    await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Filters" })).toBeHidden();
  });
});
