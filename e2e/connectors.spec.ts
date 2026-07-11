import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

test.describe("Canonical connectors", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("connectors page loads with catalog", async ({ page }) => {
    await page.goto("/connectors");
    await expect(page.getByRole("heading", { name: /^Connectors$/i })).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body).toMatch(/Catalog|Installations/i);
    expect(body).not.toMatch(/prisma|sql|stack trace/i);
  });

  test("integration hub links to canonical connectors", async ({ page }) => {
    await page.goto("/integrations");
    const link = page.getByRole("link", { name: /Connectors/i }).first();
    await expect(link).toHaveAttribute("href", "/connectors");
  });

  test("source connectors page shows compliance labels", async ({ page }) => {
    await page.goto("/sources/connectors");
    const body = await page.locator("body").innerText();
    expect(body).toMatch(/Connector Registry|compliance|Blocked/i);
  });
});
