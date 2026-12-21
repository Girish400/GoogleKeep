import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  use: {
    baseURL: process.env.LIVE_URL || "http://localhost:4173/GoogleKeep/",
    channel: process.platform === "win32" ? "chrome" : undefined,
  },
  webServer: process.env.LIVE_URL
    ? undefined
    : {
        command: "npm run preview -- --host localhost",
        url: "http://localhost:4173/GoogleKeep/",
      },
});
