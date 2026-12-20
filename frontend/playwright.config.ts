import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL: "http://localhost:5279",
    channel: process.env.BROWSER_CHANNEL || "msedge",
  },
  webServer: {
    command: "npm run dev -- --port 5279",
    url: "http://localhost:5279",
  },
});
