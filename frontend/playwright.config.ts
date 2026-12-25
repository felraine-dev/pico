import { defineConfig } from "@playwright/test";
const browser = process.env.PICO_BROWSER;
export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL: "http://localhost:5279",
    ...(browser === "firefox" || browser === "webkit"
      ? { browserName: browser }
      : { channel: process.env.BROWSER_CHANNEL || "msedge" }),
  },
  webServer: {
    command: "npm run dev -- --port 5279",
    url: "http://localhost:5279",
  },
});
