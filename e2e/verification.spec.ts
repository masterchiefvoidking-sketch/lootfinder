import { test, expect } from "@playwright/test";

test.describe("Canonical verification surfaces", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill("dev@lootfinder.local");
    await page.getByLabel("Password").fill("devpassword");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/(ecc)?$/);
  });

  test("verification dashboard loads", async ({ page }) => {
    await page.goto("/verification");
    await expect(page.getByRole("heading", { name: /verification/i })).toBeVisible();
  });

  test("opportunity detail shows verification context", async ({ page }) => {
    await page.goto("/pipeline");
    const link = page.locator('a[href^="/opportunities/"]').first();
    if (await link.count()) {
      await link.click();
      await expect(page.locator("body")).toContainText(/verif|evidence|confidence/i);
    }
  });

  test("verification feedback page loads", async ({ page }) => {
    await page.goto("/verification/feedback");
    await expect(page.locator("body")).toContainText(/feedback|report/i);
  });
});
