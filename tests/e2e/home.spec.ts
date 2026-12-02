import { expect, test } from "@playwright/test";

test.describe("homepage", () => {
  test("renders the hero headline and search", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Hop in");
    await expect(page.getByRole("form", { name: "Search housing" })).toBeVisible();
  });

  test("header shows the wordmark followed by the frog mark", async ({ page }) => {
    await page.goto("/");
    const home = page.locator("header").getByRole("link", { name: "Lilypad home" });
    await expect(home).toContainText("Lilypad");
    const mark = home.locator("img");
    await expect(mark).toBeVisible();
    // Loaded, not a broken image, and placed after the name.
    expect(await mark.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const [word, frog] = await Promise.all([
      home.getByText("Lilypad").boundingBox(),
      mark.boundingBox(),
    ]);
    expect(frog!.x).toBeGreaterThan(word!.x + word!.width - 1);
  });

  test("hero search stays inside the hero frame while scrolling", async ({ page }) => {
    await page.goto("/");
    const form = page.getByRole("form", { name: "Search housing" });
    await expect(form).toBeVisible();
    // Step through the sticky part of the hero. The frame clips its content, so the search
    // (dropdown and date button) must never sit below the frame's bottom edge.
    for (const y of [0, 150, 300, 450]) {
      // Scroll, then let the scroll-linked motion values settle for a few frames before measuring.
      const gap = await form.evaluate(async (el, top) => {
        window.scrollTo(0, top);
        for (let i = 0; i < 10; i++) await new Promise((r) => requestAnimationFrame(r));
        const frame = el.closest(".sticky");
        if (!frame) return -1;
        return frame.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom;
      }, y);
      expect(gap, `search bottom vs frame bottom at scrollY ${y}`).toBeGreaterThanOrEqual(0);
    }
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
