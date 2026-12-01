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

test.describe("login", () => {
  test("edu detection shows the university", async ({ page }) => {
    await page.goto("/login");
    const email = page.getByLabel("Email");
    await fillEmail(page, "maya.chen@ucla.edu", /Verified student at UCLA/);

    await email.fill("anita.desai@northwindrobotics.example.com");
    await expect(page.getByTestId("email-detection")).toContainText(
      "Employer account at Northwind Robotics",
    );

    await email.fill("someone@gmail.com");
    await expect(page.getByTestId("email-detection")).toContainText("Not a school email");
  });

  test("sign-in redirects to next", async ({ page }) => {
    await page.goto("/login?next=%2Fsaved");
    await fillEmail(page, "jamie.lee@berkeley.edu", /UC Berkeley/);
    await page.getByRole("button", { name: "Send code" }).click();

    const code = page.getByLabel("Six-digit code");
    await expect(code).toBeFocused();
    await expect(page.getByText("We sent a code to jamie.lee@berkeley.edu.")).toBeVisible();
    await code.fill("12");
    await page.getByRole("button", { name: "Verify code" }).click();
    await expect(page.locator('p[role="alert"]')).toContainText("Enter the 6 digits");
    await code.fill("987654");
    await page.getByRole("button", { name: "Verify code" }).click();

    await expect(page.getByRole("radio", { name: "I'm looking for housing" })).toBeChecked();
    await page.getByRole("radio", { name: "I have a place to sublet" }).check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();

    await expect(page).toHaveURL(/\/saved$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Nothing saved yet.");
  });

  test("invalid email is rejected and the flow is keyboard operable", async ({ page }) => {
    await page.goto("/login");
    await fillEmail(page, "x@gmail.com", /Not a school email/);
    await page.getByLabel("Email").fill("not-an-email");
    await page.keyboard.press("Enter");
    await expect(page.locator('p[role="alert"]')).toContainText("Enter a valid email address");
  });

  test("role from the query string is preselected", async ({ page }) => {
    await page.goto("/login?role=employer_admin");
    await fillEmail(page, "someone@harborhealth.example.com", /Harbor Health/);
    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByLabel("Six-digit code").fill("111111");
    await page.getByRole("button", { name: "Verify code" }).click();
    await expect(page.getByRole("radio", { name: "I'm hiring interns" })).toBeChecked();
  });
});
