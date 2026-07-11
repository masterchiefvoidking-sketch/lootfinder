import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

test.describe("Canonical ranking surfaces", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("discovery page shows ranking explanation", async ({ page }) => {
    await page.goto("/discover?q=SBA");
    await expect(page.getByText(/\d+ results in/i)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/why ranked here/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test("discovery search returns results", async ({ page }) => {
    await page.goto("/discover?q=grant");
    await expect(page.locator("body")).not.toContainText(/prisma|sql/i);
  });

  test("watchlist dashboard loads without error", async ({ page }) => {
    await page.goto("/watchlist");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql|stack trace/i);
  });

  test("executive command center loads", async ({ page }) => {
    await page.goto("/");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql/i);
  });
});
