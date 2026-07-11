import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

test.describe("Canonical activity timeline", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("activity timeline page loads", async ({ page }) => {
    await page.goto("/timeline");
    await expect(page.getByRole("heading", { name: /activity timeline/i })).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql|stack trace/i);
  });

  test("category filter navigation works", async ({ page }) => {
    await page.goto("/timeline");
    await page.getByRole("link", { name: /discovery/i }).first().click();
    await page.waitForURL(/category=DISCOVERY/, { timeout: 10_000 });
    await expect(page.getByRole("heading", { name: /activity timeline/i })).toBeVisible();
  });

  test("opportunity detail still shows history timeline", async ({ page }) => {
    await page.goto("/");
    const oppLink = page.getByRole("link", { name: /view|opportunity|grant/i }).first();
    if ((await oppLink.count()) === 0) {
      test.skip();
      return;
    }
    await oppLink.click();
    await expect(page.getByText(/history timeline/i)).toBeVisible({ timeout: 15_000 });
  });
});
