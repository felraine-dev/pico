import { test, expect } from "@playwright/test";

test("bell and inbox update without reload and recheck on return", async ({
  page,
}) => {
  await page.clock.install();
  let delivered = false;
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
      json: {
        source: "Illustrative",
        watches: [],
        notices: delivered
          ? [
              {
                id: "example",
                symbol: "VOO",
                kind: "ABOVE",
                target: 100,
                day: "2026-06-30",
                seen: false,
              },
            ]
          : [],
      },
    }),
  );
  await page.goto("/notifications");
  await expect(page.getByText(/No notifications yet/)).toBeVisible();
  delivered = true;
  await page.clock.fastForward(21000);
  await expect(page.getByLabel("1 unread notifications")).toBeVisible();
  await expect(page.getByText("VOO")).toBeVisible();
  await expect(page.getByLabel("Notification pages")).toHaveCount(0);
  delivered = false;
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true })),
  );
  await expect(page.getByText(/No notifications yet/)).toBeVisible();
});

test("reading a notification keeps the current inbox page", async ({
  page,
}) => {
  const notices = Array.from({ length: 6 }, (_, i) => ({
    id: String(i),
    symbol: i === 5 ? "VOO" : "AAPL",
    kind: "GAIN",
    day: "2026-06-30",
    seen: false,
  }));
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: {
        token: "test",
        expiresAt: new Date(Date.now() + 120000).toISOString(),
        user: { email: "test@example.com", fullName: "Test", theme: "sage" },
      },
    }),
  );
  await page.route("**/api/intelligence", (route) =>
    route.fulfill({ json: { source: "Illustrative", watches: [], notices } }),
  );
  await page.route("**/api/intelligence/read", (route) => {
    notices[Number(route.request().postDataJSON().id)].seen = true;
    return route.fulfill({ status: 200 });
  });
  await page.goto("/notifications");
  await expect(page.getByText("Mark as read")).toHaveCount(5);
  await expect(page.getByLabel("6 unread notifications")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByText("Mark as read").click();
  await expect(page.getByLabel("5 unread notifications")).toBeVisible();
  await expect(page.getByText("VOO")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();
  await page.setViewportSize({ width: 375, height: 750 });
  await page.getByRole("button", { name: "Previous" }).click();
  await expect(page.getByText("Mark as read")).toHaveCount(5);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});

test("watch a stock, set a target, ask Pico and read a notification", async ({
  page,
}) => {
  const source = "Illustrative data";
  let watches: {
    symbol: string;
    direction: string | null;
    target: number | null;
  }[] = [];
  let seen = false;
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/session"))
      return route.fulfill({
        json: {
          token: "test",
          expiresAt: new Date(Date.now() + 120000),
          user: { email: "user@example.com", fullName: "Alex", theme: "sage" },
        },
      });
    if (path.endsWith("/overview"))
      return route.fulfill({
        json: {
          source,
          stocks: [
            {
              company: { symbol: "AAPL", name: "Apple", sector: "Technology" },
              latest: { close: 105, time: "2026-06-30T18:00:00Z" },
              previous: 100,
              trend: [100, 105],
            },
          ],
        },
      });
    if (path.endsWith("/intelligence"))
      return route.fulfill({
        json: {
          source,
          watches,
          notices: [
            {
              id: "example",
              symbol: "AAPL",
              kind: "GAIN",
              day: "2026-06-30",
              seen,
            },
          ],
        },
      });
    if (path.endsWith("/watch")) {
      const edit = route.request().postDataJSON();
      watches = [
        {
          symbol: edit.symbol,
          direction: edit.direction ?? null,
          target: edit.target ?? null,
        },
      ];
      return route.fulfill({ status: 200 });
    }
    if (path.endsWith("/read")) {
      seen = true;
      return route.fulfill({ status: 200 });
    }
    return route.fulfill({ status: 404 });
  });
  await page.goto("/watchlist");
  const search = page.getByRole("searchbox");
  await search.fill("apple");
  await page.getByText("Add to watchlist").click();
  await search.clear();
  const savedIcon = page
    .getByRole("button", { name: "Remove from watchlist" })
    .locator("svg");
  await expect(savedIcon).toBeVisible();
  for (const [theme, color] of Object.entries({
    midnight: "rgb(16, 185, 129)",
    editorial: "rgb(54, 92, 69)",
    sage: "rgb(82, 121, 111)",
  })) {
    await page.locator("html").evaluate((el, value) => {
      el.dataset.theme = value;
    }, theme);
    await expect(savedIcon).toHaveCSS("color", color);
  }
  await page.getByText("Set price alert").click();
  await page.getByLabel("Target in USD").fill("110");
  await page.getByText("Save alert").click();
  await expect(page.getByText(/At or above.*110/)).toBeVisible();
  await page.getByRole("link", { name: "Pico Assistant" }).click();
  await page.setViewportSize({ width: 1528, height: 742 });
  await expect(page.getByRole("log")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    742,
  );
  await page.getByText("Show my alerts").click();
  await expect(page.getByText(/AAPL.*110/)).toBeVisible();
  await page.getByLabel("Ask Pico", { exact: true }).fill("AAPL");
  await page.getByLabel("Send question").click();
  await expect(page.getByText(/AAPL.*105.*5.00%/)).toHaveCount(2);
  const history = page.getByRole("log", { name: "Pico conversation" });
  for (const width of [1528, 1366, 375]) {
    await page.setViewportSize({ width, height: 742 });
    const pageHeight = () =>
      page.evaluate(() => document.documentElement.scrollHeight);
    const height = await pageHeight();
    if (width >= 1024) expect(height).toBe(742);
    for (let i = 0; i < 5; i++)
      await page.getByRole("button", { name: "How do alerts work?" }).click();
    expect(await pageHeight()).toBe(height);
    expect(
      await history.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
        return el.scrollTop;
      }),
    ).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Show my alerts" }).click();
    await expect(history).toHaveJSProperty("scrollTop", 0);
    expect(await pageHeight()).toBe(height);
  }
  await page.setViewportSize({ width: 375, height: 750 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByLabel("1 unread notifications").click();
  await page.getByText("Mark as read").click();
  await expect(page.getByText("Mark as read")).toHaveCount(0);
});

test("watchlist and insights paginate independently of assistant answers", async ({
  page,
}) => {
  const symbols = ["AAPL", "MSFT", "VOO", "NVDA", "META", "AMD"];
  const stocks = symbols.map((symbol, i) => ({
    company: {
      symbol,
      name:
        i === 1
          ? "Example long company name with multiple words"
          : symbol + " example",
      sector: "Example",
    },
    previous: 100,
    latest: { close: i === 1 ? 9.75 : 101 + i, time: "2026-06-30T18:00:00Z" },
    trend: [100, 101 + i],
  }));
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/session"))
      return route.fulfill({
        json: {
          token: "test",
          expiresAt: new Date(Date.now() + 120000),
          user: { email: "user@example.com", fullName: "Alex", theme: "sage" },
        },
      });
    if (path.endsWith("/overview"))
      return route.fulfill({ json: { source: "Illustrative", stocks } });
    if (path.endsWith("/watch")) symbols.pop();
    return route.fulfill({
      json: {
        source: "Illustrative",
        watches: symbols.map((symbol) => ({
          symbol,
          direction: null,
          target: null,
        })),
        notices: [],
      },
    });
  });
  await page.goto("/watchlist");
  await expect(page.getByText("Set price alert")).toHaveCount(5);
  for (const width of [375, 1024, 1528]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => document.fonts.ready);
    for (const cells of [
      page.locator("section strong").filter({ hasText: /^\$/ }),
      page.locator("section span").filter({ hasText: /%$/ }),
      page.getByText("Jun 30, 2026"),
    ]) {
      await expect(cells).toHaveCount(5);
      const edges = await cells.evaluateAll((nodes) =>
        nodes.map((node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return range.getBoundingClientRect().right;
        }),
      );
      expect(Math.max(...edges) - Math.min(...edges)).toBeLessThan(1);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Set price alert")).toHaveCount(1);
  await page.getByText("Remove from watchlist").click();
  await expect(page.getByText("Set price alert")).toHaveCount(5);
  await expect(page.getByLabel("Watchlist pages")).toHaveCount(0);
  await page.getByRole("link", { name: "Pico Assistant" }).click();
  await expect(page.getByText("META example")).toBeVisible();
  await expect(page.getByText("AAPL example")).toHaveCount(0);
  await page.getByLabel("Ask Pico", { exact: true }).fill("AAPL");
  await page.getByLabel("Send question").click();
  await expect(page.getByRole("log")).toContainText("AAPL · $101.00");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("AAPL example")).toBeVisible();
  await expect(page.getByRole("log")).toContainText("AAPL · $101.00");
  await page.setViewportSize({ width: 375, height: 750 });
  await page.getByRole("button", { name: "Previous" }).click();
  await expect(page.getByText("META example")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
