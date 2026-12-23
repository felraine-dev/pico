import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("simulate a purchase without recording it", async ({ page }) => {
  test.skip(
    process.env.PICO_PORTFOLIO_E2E !== "true" ||
      process.env.VITE_API_URL !== "http://localhost:18081/api",
    "Requires isolated test API",
  );
  test.setTimeout(60000);
  page.setDefaultTimeout(8000);
  await page.goto("/register");
  await page.locator("#fullName").fill("Portfolio Tester");
  await page.locator("#email").fill(randomUUID() + "@example.com");
  const password = randomUUID();
  await page.locator("#password").fill(password);
  await page.locator("#confirmation").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await page.getByRole("link", { name: "Trade Planner" }).click();
  await page.getByText("Try an example").click();
  await page.getByRole("button", { name: "Calculate" }).click();
  await expect(page.getByText("$198.00")).toBeVisible();
  await page.getByText("Include shares I already own").click();
  await expect(page.getByText("$198.00")).toHaveCount(0);
  await page.getByLabel("Existing shares").fill("10");
  await page.getByLabel("Existing total cost basis").fill("899");
  await page.getByRole("button", { name: "Calculate" }).click();
  await expect(page.getByText("$95.00")).toBeVisible();
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByText("Reset", { exact: true }).click();
  await page.getByText("By budget").click();
  await page.getByLabel("Budget including fee").fill("100");
  await page.getByLabel("Buy price per share").fill("3");
  await page.getByRole("button", { name: "Calculate" }).click();
  await expect(page.getByText("33.333333").first()).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
