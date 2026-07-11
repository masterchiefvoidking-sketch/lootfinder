import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

test.describe("Canonical saved searches", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("searches management page loads", async ({ page }) => {
    await page.goto("/searches");
    await expect(page.getByRole("heading", { name: /saved searches/i })).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql|stack trace/i);
  });

  test("legacy discover saved route redirects", async ({ page }) => {
    await page.goto("/discover/saved");
    await page.waitForURL(/\/searches/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: /saved searches/i })).toBeVisible();
  });

  test("discover page links to canonical searches", async ({ page }) => {
    await page.goto("/discover");
    const link = page.getByRole("link", { name: /saved searches/i }).first();
    await expect(link).toHaveAttribute("href", "/searches");
  });
});
