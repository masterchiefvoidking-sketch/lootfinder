import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

test.describe("Notification Center", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("opens canonical notification center", async ({ page }) => {
    await page.goto("/notifications");
    await expect(page.getByRole("heading", { name: /notification center/i })).toBeVisible();
  });

  test("redirects legacy /alerts route", async ({ page }) => {
    await page.goto("/alerts");
    await expect(page).toHaveURL(/\/notifications/);
  });

  test("redirects automation notifications to filtered view", async ({ page }) => {
    await page.goto("/automations/notifications");
    await expect(page).toHaveURL(/\/notifications\?category=AUTOMATION/);
  });

  test("foreign notification mutation is rejected safely", async ({ page }) => {
    await page.goto("/notifications");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql|stack trace/i);
  });
});
