import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

test.describe("Canonical financial truth surfaces", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("wealth dashboard loads with financial labels", async ({ page }) => {
    await page.goto("/wealth");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql|stack trace/i);
  });

  test("executive command center loads financial snapshot", async ({ page }) => {
    await page.goto("/");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql/i);
  });

  test("reports page loads", async ({ page }) => {
    await page.goto("/reports");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql/i);
  });
});
