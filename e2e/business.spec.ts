import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

test.describe("Contractor business wealth workflow", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("business dashboard loads with domains and field capture", async ({ page }) => {
    await page.goto("/business");
    await expect(page.getByRole("heading", { name: /Business Wealth Dashboard/i })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(/Opportunity Domains/i)).toBeVisible();
    await expect(page.getByText(/Field Capture/i)).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql|stack trace/i);
  });

  test("field capture form submits without error", async ({ page }) => {
    await page.goto("/business");
    await page.getByLabel(/Title/i).first().fill(`E2E rebate capture ${Date.now()}`);
    await page.getByRole("button", { name: /Save capture/i }).click();
    await expect(page.getByText(/saved|synced/i)).toBeVisible({ timeout: 15_000 });
  });

  test("LootLord answers contractor business question", async ({ page }) => {
    await page.goto("/copilot");
    const input = page.getByLabel(/ask lootlord/i);
    await input.fill("What should my construction company apply for this month?");
    await input.press("Enter");
    await expect(page.getByText(/business|apply|opportunit/i).first()).toBeVisible({ timeout: 30_000 });
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql/i);
  });
});
