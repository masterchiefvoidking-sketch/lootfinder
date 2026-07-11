import { execSync } from "child_process";

export default async function globalSetup() {
  execSync("npx tsx prisma/seed.ts", {
    stdio: "inherit",
    env: {
      ...process.env,
      AUTH_SECRET: process.env.AUTH_SECRET ?? "test-secret-for-e2e",
      SEED_USER_PASSWORD: process.env.SEED_USER_PASSWORD ?? "devpassword",
    },
  });
}
