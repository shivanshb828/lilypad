import { expect, test } from "@playwright/test";

const PAGES = [
  { path: "/guide", h1: /sublet/i },
  { path: "/safety", h1: /verified/i },
  { path: "/privacy", h1: /collect/i },
  { path: "/terms", h1: /rules/i },
  { path: "/contact", h1: /person answers/i },
  { path: "/cities/los-angeles", h1: /Intern housing in/ },
  { path: "/universities/ucla", h1: /near UCLA/ },
  { path: "/universities/georgia-tech", h1: /near Georgia Tech/ },
];

for (const p of PAGES) {
  test(`${p.path} renders an h1 and has no emojis or exclamation marks`, async ({ page }) => {
    await page.goto(p.path);
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    await expect(h1).toContainText(p.h1);
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(text).not.toMatch(/!/);
    // Never "escrow" except in the one permitted sentence.
    const stripped = text.replaceAll("not a bank or an escrow agent", "");
    expect(stripped.toLowerCase()).not.toContain("escrow");
  });
}

test("content pages have a working table of contents", async ({ page }) => {
  await page.goto("/terms");
  const toc = page.getByRole("navigation", { name: "On this page" });
  await expect(toc).toBeVisible();
  await toc.getByRole("link", { name: "Cancellations" }).click();
  await expect(page).toHaveURL(/#cancellation$/);
  await expect(page.getByRole("heading", { name: "Cancellations" })).toBeInViewport();
  await expect(page.getByRole("table", { name: /cancelled before move-in/ })).toBeVisible();
});

test("city page lists up to eight places and links to the search and universities", async ({
  page,
}) => {
  await page.goto("/cities/los-angeles");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Westwood, Los Angeles");
  const cards = page.getByTestId("city-listings").locator("article");
  await expect(cards).toHaveCount(8);
  await expect(page.getByRole("link", { name: /See all \d+ in Westwood/ }).first()).toHaveAttribute(
    "href",
    "/search?city=los-angeles",
  );
  const uni = page.getByRole("link", { name: "University of California, Los Angeles" });
  await uni.scrollIntoViewIfNeeded();
  // Let the smooth-scroll settle so the click lands on the link, not on moving content.
  await expect(page.locator("html")).not.toHaveClass(/lenis-scrolling/);
  await uni.click();
  await expect(page).toHaveURL(/\/universities\/ucla$/);
  await expect(page.getByText("Verify with your @ucla.edu or @g.ucla.edu address.")).toBeVisible();
});

test("city FAQ opens with the keyboard", async ({ page }) => {
  await page.goto("/cities/chicago");
  const summary = page.locator("summary").first();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("details").first()).toHaveAttribute("open", "");
});

test("contact form validates, then toasts Sent and clears", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Enter your name")).toBeVisible();
  await page.getByLabel("Your name").fill("Maya Chen");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill("maya.chen@ucla.edu");
  await page.getByLabel("I am").click();
  await page.getByRole("option", { name: "Student subletting a place" }).click();
  await page
    .getByRole("textbox", { name: "Message", exact: true })
    .fill("My landlord wants a copy of the sublease agreement.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Sent", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Your name")).toHaveValue("");
});

test("unknown city and university slugs 404", async ({ request }) => {
  // Checked as a raw request so the status is the one the server sends, not a client transition.
  const city = await request.get("/cities/atlantis");
  expect(city.status()).toBe(404);
  const uni = await request.get("/universities/hogwarts");
  expect(uni.status()).toBe(404);
});
