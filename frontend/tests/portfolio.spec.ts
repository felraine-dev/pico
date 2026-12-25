import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("record, review and correct manual portfolio transactions", async ({
  page,
}) => {
  test.skip(
    process.env.PICO_PORTFOLIO_E2E !== "true" ||
      process.env.VITE_API_URL !== "http://localhost:18081/api",
    "Requires isolated test API",
  );
  test.setTimeout(60000);
  page.setDefaultTimeout(8000);
  await page.goto("/register");
  const icon = await page.locator('link[rel="icon"]').getAttribute("href");
  expect(icon).toBe("/pico.svg");
  expect((await page.request.get(icon!)).ok()).toBe(true);
  await page.locator("#fullName").fill("Portfolio Tester");
  await page.locator("#email").fill(randomUUID() + "@example.com");
  const password = randomUUID();
  await page.locator("#password").fill(password);
  await page.locator("#confirmation").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("link", { name: "Portfolios", exact: true }).click();
  await page.getByRole("button", { name: "New portfolio" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByLabel("Portfolio name")).toBeFocused();
  await page.getByLabel("Portfolio name").fill("Long term");
  await page.getByRole("button", { name: "Create portfolio" }).click();
  await page.getByText("Add your first entry").click();
  await page.locator('[name="day"]').fill("2025-02-03");
  await page.getByLabel("Amount (USD)").fill("1000");
  await page.getByText("Record deposit").click();
  await expect(page.getByText("Deposit recorded.")).toBeVisible();
  const type = page.getByRole("combobox", { name: "Type" });
  for (const kind of ["BUY", "SELL"]) {
    await type.selectOption(kind);
    if (kind === "BUY") {
      const symbol = page.getByRole("combobox", { name: "Symbol" });
      await symbol.fill("Facebook");
      await expect(
        page.getByRole("option", { name: /META.*Facebook/ }),
      ).toBeVisible();
      await symbol.press("ArrowDown");
      await symbol.press("Enter");
      await expect(symbol).toHaveValue("META");
      await symbol.fill("Apple");
      await page.getByRole("option", { name: /AAPL.*Apple/ }).click();
      await expect(symbol).toHaveValue("AAPL");
    }
    await page.locator('[name="day"]').fill("2025-02-04");
    await page.getByLabel("Symbol").fill("aapl");
    await page.getByLabel("Shares").fill(kind === "BUY" ? "2" : "3");
    await page
      .getByLabel("Price per share (USD)")
      .fill(kind === "BUY" ? "100" : "110");
    await page.getByLabel("Fee (USD)").fill("1");
    const submit = page.getByRole("button", {
      name: "Record " + kind.toLowerCase(),
    });
    await submit.click();
    if (kind === "SELL") {
      await expect(page.getByRole("alert")).toContainText("Insufficient AAPL");
      await page.getByLabel("Shares").fill("1");
      await submit.click();
    }
    await expect(page.getByText(/recorded\./)).toBeVisible();
  }
  await page.getByText("View holdings").click();
  await expect(page.getByText("$8.50", { exact: true })).toBeVisible();
  await expect(page.getByText("$908.00", { exact: true })).toBeVisible();
  await expect(page.getByText("Allocation by asset")).toBeVisible();
  await expect(page.getByText("+8.46%", { exact: true })).toBeVisible();
  await expect(
    page.getByLabel("Portfolio value history").getByRole("button").last(),
  ).toBeVisible();
  await expect(page.locator("circle[pathLength]")).toHaveCount(2);
  await expect(page.getByText(/Latest available closes/)).toBeVisible();
  await page.getByText("View analytics").click();
  await expect(page.getByText(/Latest available closes/)).toBeVisible();
  await expect(page.getByText("Performance vs. SPY")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const line = page.locator("polyline").last();
  await line.evaluate((el) => {
    const changes = new Set<string | null>();
    const observer = new MutationObserver(() => {
      changes.add(el.getAttribute("points"));
      el.setAttribute("data-frames", String(changes.size));
    });
    observer.observe(el, { attributes: true, attributeFilter: ["points"] });
    setTimeout(() => observer.disconnect(), 2000);
  });
  await page.getByLabel("Compare with").selectOption("QQQ");
  await expect
    .poll(async () => Number(await line.getAttribute("data-frames")))
    .toBeGreaterThan(2);
  await expect(page.getByText("Performance vs. QQQ")).toBeVisible();
  const panel = page
    .locator("section")
    .filter({ hasText: "Performance vs. QQQ" })
    .first();
  const stroke = await panel
    .locator("polyline")
    .last()
    .evaluate((el) => getComputedStyle(el).stroke);
  await expect(panel.locator(".border-dashed")).toHaveCSS(
    "border-top-color",
    stroke,
  );
  await expect(
    page.getByText("Your largest holding", { exact: false }),
  ).toContainText("AAPL");
  await expect(page.getByText("Technology", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 800 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByText("View holdings").click();
  await expect(
    page.getByText("Market price").filter({ visible: true }),
  ).toHaveCount(1);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  await expect(page.getByText("$908.00", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByText("Record transaction").click();
  await expect(page.getByText("Portfolio", { exact: true })).toBeVisible();
  await expect(page.getByText("Undo last entry")).toHaveCount(0);
  await page
    .locator("section")
    .filter({ hasText: "Sell AAPL" })
    .last()
    .getByText("Delete")
    .click();
  await page.getByText("Confirm removal").click();
  await expect(page.getByText("Transaction deleted.")).toBeVisible();
  await expect(page.getByText("$799.00", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("link", { name: "Portfolios", exact: true }).click();
  const existing = page
    .locator('a[href^="/portfolios/"]')
    .filter({ hasText: "Long term" });
  const position = await existing.boundingBox();
  await page.getByRole("button", { name: "New portfolio" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await existing.boundingBox()).toEqual(position);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "New portfolio" }).click();
  await page.getByLabel("Portfolio name").fill("Second book");
  await page.getByRole("button", { name: "Create portfolio" }).click();
  await page.getByText("Add your first entry").click();
  await expect(page.getByText("Available cash")).toContainText("$0.00");
  await page
    .getByRole("combobox", { name: "Portfolio" })
    .selectOption({ label: "Long term" });
  await expect(page.getByText("Available cash")).toContainText("$799.00");
  const deposit = page.locator("section").filter({ hasText: "Deposit" }).last();
  await deposit.getByText("Edit", { exact: true }).click();
  await page.getByLabel("Amount (USD)").fill("1100");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Save changes").click();
  await expect(page.getByText("Available cash")).toContainText("$899.00");
  await deposit.getByText("Delete").click();
  await page.getByText("Confirm removal").click();
  await expect(page.getByRole("alert")).toContainText("Insufficient cash");
  await page
    .locator("section")
    .filter({ hasText: "Buy AAPL" })
    .last()
    .getByText("Delete")
    .click();
  await page.getByText("Confirm removal").click();
  await expect(page.getByText("Available cash")).toContainText("$1,100.00");
});

test("benchmark selection survives empty and cash-only portfolios", async ({
  page,
}) => {
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: {
        token: "test",
        expiresAt: new Date(Date.now() + 600000).toISOString(),
        user: {
          email: "test@example.com",
          fullName: "Test",
          theme: "midnight",
        },
      },
    }),
  );
  await page.route("**/api/intelligence", (route) =>
    route.fulfill({
      json: { source: "Example", watches: [], notices: [] },
    }),
  );
  await page.route("**/api/portfolios", (route) =>
    route.fulfill({
      json: [
        { id: "second", name: "Second book" },
        { id: "long", name: "Long term" },
      ],
    }),
  );
  await page.route("**/api/portfolios/*", async (route) => {
    const second = route.request().url().endsWith("/second");
    if (!second) await new Promise((resolve) => setTimeout(resolve, 900));
    await route.fulfill({
      json: {
        book: {
          id: second ? "second" : "long",
          name: second ? "Second book" : "Long term",
        },
        source: "Example",
        summary: { holdings: [], cashWeight: null, dividends: 0 },
        history: [],
        entries: second ? [] : [{ kind: "DEPOSIT" }],
        analytics: {
          comparisons: second
            ? {}
            : { QQQ: [{ day: "2026-12-25", portfolio: 0, benchmark: 0 }] },
          sectors: {},
          income: {},
        },
      },
    });
  });
  await page.goto("/analytics");
  const benchmark = page.getByLabel("Compare with");
  await expect(benchmark.locator("option")).toHaveCount(6);
  await benchmark.selectOption("QQQ");
  await expect(page.getByText("Performance vs. QQQ")).toBeVisible();
  await expect(page.getByText(/Record your first transaction/)).toBeVisible();

  await page
    .getByRole("combobox", { name: "Portfolio" })
    .selectOption({ label: "Long term" });
  await expect(page.getByText(/Showing Second book/)).toBeVisible();
  await expect(page.getByText(/Record your first transaction/)).toBeVisible();
  await expect(page.getByText("Dividend income")).toBeVisible();
  await expect(page.getByText(/One matching date/)).toBeVisible();
  await benchmark.selectOption("SPY");
  await expect(page.getByText(/No matching dates/)).toBeVisible();
});
