import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

const MOBILE_VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 414, height: 896 },
];

test.describe("Mobile field operations", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  for (const viewport of MOBILE_VIEWPORTS) {
    test(`field dashboard fits ${viewport.width}px without horizontal scroll`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/field");
      await expect(page.getByRole("heading", { name: /Field Operations/i })).toBeVisible({ timeout: 20_000 });
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
    });
  }

  test("offline capture queues and shows sync status", async ({ page, context }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/field/capture?mode=photo");
    await context.setOffline(true);
    await page.getByLabel(/^Title$/i).fill(`Offline capture ${Date.now()}`);
    await page.getByRole("button", { name: /Save capture/i }).click();
    await expect(page.getByText(/saved locally|queued/i)).toBeVisible({ timeout: 10_000 });
    await context.setOffline(false);
    await page.goto("/field/capture?mode=photo");
    await expect(page.locator("body")).toContainText(/Field capture|Title/i);
  });

  test("mobile search page loads", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/field/search");
    await expect(page.getByLabel(/Mobile search/i)).toBeVisible();
  });
});
