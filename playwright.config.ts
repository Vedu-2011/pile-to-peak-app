import { defineConfig } from "@playwright/test";
const url = process.env.BASE_URL ?? "http://localhost:3170";
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2,
  use: { baseURL: url },
  projects: [
    { name: "phone", use: { viewport: { width: 375, height: 812 }, hasTouch: true } },
    { name: "laptop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  ...(process.env.BASE_URL ? {} : { webServer: { command: "npm start", url, reuseExistingServer: true } }),
});
