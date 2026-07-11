import { test, expect } from "@playwright/test";

const SEED_EMAIL = "dev@lootfinder.local";
const SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? "devpassword";

test.describe("Anonymous access", () => {
  test("redirects protected dashboard to sign-in", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/sign-in/);
    await expect(page.getByRole("heading", { name: /sign in to lootfinder/i })).toBeVisible();
  });

  test("redirects nested protected route to sign-in", async ({ page }) => {
    await page.goto("/pipeline");
    await expect(page).toHaveURL(/\/sign-in/);
    expect(page.url()).toContain("callbackUrl");
  });

  test("allows public sign-in page", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
  });
});

test.describe("Authenticated access", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("seed user can access dashboard", async ({ page }) => {
    await expect(page).not.toHaveURL(/\/sign-in/);
    await expect(page.locator("body")).not.toContainText("Invalid email or password");
  });

  test("sign-out blocks protected content", async ({ page, context }) => {
    await context.clearCookies();
    await page.goto("/pipeline");
    await expect(page).toHaveURL(/\/sign-in/);
  });
});

test.describe("Cross-user route safety", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).waitFor({ timeout: 30_000 });
    await page.getByLabel(/email/i).fill(SEED_EMAIL);
    await page.getByLabel(/password/i).fill(SEED_PASSWORD);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL((url) => !url.pathname.includes("/sign-in"), { timeout: 30_000 });
  });

  test("foreign opportunity ID does not expose other-user title patterns", async ({ page }) => {
    await page.goto("/opportunities/nonexistent-other-user-opp-id");
    const body = await page.locator("body").innerText();
    expect(body.toLowerCase()).not.toMatch(/password|secret|credential/);
    // Safe not-found or empty state — must not show stack traces
    expect(body).not.toMatch(/prisma|sql/i);
  });

  test("foreign project route returns safe response", async ({ page }) => {
    await page.goto("/projects/nonexistent-other-user-project");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/prisma|sql|stack trace/i);
  });
});
