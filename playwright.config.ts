import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  ...(process.env.PLAYWRIGHT_SKIP_WEBSERVER
    ? {}
    : {
        webServer: {
          command: "npm run start",
          url: "http://localhost:3000/sign-in",
          reuseExistingServer: false,
          timeout: 180_000,
          env: {
            E2E_DISABLE_SIGN_IN_RATE_LIMIT: "1",
            AUTH_SECRET: process.env.AUTH_SECRET ?? "test-secret-for-e2e",
          },
        },
      }),
});
