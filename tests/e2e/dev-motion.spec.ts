import { expect, test } from "@playwright/test";

test.describe("/dev/motion", () => {
  test("renders every primitive section", async ({ page }) => {
    await page.goto("/dev/motion");
    for (const id of [
      "hero-reveal",
      "line-reveal",
      "clip-reveal",
      "image-reveal",
      "page-transition",
    ]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
  });

  test("reports the reduced-motion preference", async ({ page }, testInfo) => {
    await page.goto("/dev/motion");
    const expected =
      testInfo.project.name === "chromium-reduced-motion" ? "reduce" : "no-preference";
    await expect(page.getByTestId("reduced-motion-state")).toContainText(expected);
  });

  test("line reveal text is readable after animation", async ({ page }) => {
    await page.goto("/dev/motion");
    const heading = page.getByTestId("line-reveal");
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toContainText("Your summer place");
    // Wait for the reveal, then check the first line is inside its mask.
    await page.waitForTimeout(1500);
    const transform = await heading
      .locator(".line-mask > span")
      .first()
      .evaluate((el) => getComputedStyle(el).transform);
    expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(transform);
  });
});
