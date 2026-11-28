import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node server/dist/index.js",
    url: "http://127.0.0.1:3100/api/health",
    env: {
      ...process.env,
      PORT: "3100",
      NODE_ENV: "development",
    },
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
