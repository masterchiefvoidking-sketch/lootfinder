import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

test.describe("Campaign 1 UX polish", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("skip link and main landmark exist", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#main-content")).toBeVisible();
    const skip = page.getByRole("link", { name: /skip to main content/i });
    await skip.focus();
    await expect(skip).toBeVisible();
  });

  test("command palette opens with keyboard", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press(process.platform === "darwin" ? "Meta+k" : "Control+k");
    await expect(page.getByRole("dialog", { name: /command palette/i })).toBeVisible({ timeout: 5000 });
  });

  test("saved searches empty state is helpful", async ({ page }) => {
    await page.goto("/searches");
    await expect(page.getByRole("heading", { name: /saved searches/i })).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|stack trace/i);
  });

  test("notifications page loads with filters", async ({ page }) => {
    await page.goto("/notifications");
    await expect(page.getByRole("heading", { name: /notifications/i })).toBeVisible();
    await expect(page.getByRole("toolbar", { name: /filters/i })).toBeVisible();
  });

  test("discover search shows structured empty or results", async ({ page }) => {
    await page.goto("/discover?q=zzzznonexistentquery12345");
    await expect(page.getByRole("heading", { name: /discover/i })).toBeVisible();
  });

  test("mobile viewport has no horizontal scroll", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
  });
});
