import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.route("**/api/intelligence", (route) =>
    route.fulfill({
      json: { source: "Illustrative", watches: [], notices: [] },
    }),
  );
  await page.route("**/api/auth/session**", (route) =>
    route.fulfill({ status: 204 }),
  );
});
test("landing stays available while the API sleeps and login retries", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({ status: ++requests === 1 ? 503 : 204 }),
  );
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  expect(requests).toBe(0);
  await page.getByRole("link", { name: "Log in" }).click();
  await expect(page.locator("#email")).toBeVisible({ timeout: 10000 });
  expect(requests).toBe(2);
});
test("guest navigation and protected routes", async ({ page }) => {
  const privateCalls: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/") && !path.startsWith("/api/auth/"))
      privateCalls.push(path);
  });
  for (const path of [
    "/dashboard",
    "/portfolios",
    "/portfolios/123",
    "/analytics",
    "/transactions",
    "/planner",
    "/markets",
    "/markets/AAPL",
    "/assistant",
    "/watchlist",
    "/notifications",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/login$/);
  }
  await page.goto("/settings");
  await expect(page).toHaveURL(/login$/);
  expect(privateCalls).toEqual([]);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login$/);
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/login", "/register"]) {
      await page.goto(path);
      await expect(page.getByLabel("Choose theme")).toHaveCount(0);
      await expect(page.locator("h1")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
});
test("session and logout with simulated API", async ({ page }) => {
  await page.route("**/api/markets/overview", (route) =>
    route.fulfill({ json: { source: "Example", stocks: [] } }),
  );
  await page.route("**/api/auth/login", (route) =>
    route.fulfill({
      json: {
        token: "test",
        expiresAt: new Date(Date.now() + 60000),
        user: { fullName: "Ada", email: "ada@example.com", theme: "sage" },
      },
    }),
  );
  await page.goto("/login");
  await page.locator("#email").fill("ada@example.com");
  await page.locator("#password").fill("test password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/dashboard$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "sage");
  const header = page.getByRole("banner");
  const profile = header.getByRole("button", { name: "Profile", exact: true });
  await expect(profile).toBeVisible();
  const controls = await header.locator("button,a").elementHandles();
  expect(controls).toHaveLength(4);
  const x = (await profile.boundingBox())!.x;
  await page.getByRole("link", { name: "Trade Planner" }).click();
  await expect(
    page.getByRole("heading", { name: "Trade Planner" }),
  ).toBeVisible();
  await page.evaluate(
    () => (document.querySelector("main")!.style.minHeight = "200vh"),
  );
  await expect.poll(async () => (await profile.boundingBox())!.x).toBe(x);
  await page.evaluate(
    () => (document.querySelector("main")!.style.minHeight = ""),
  );
  await page.route("**/api/users/preferences", (route) =>
    route.fulfill({ json: route.request().postDataJSON() }),
  );
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/settings$/);
  for (const control of controls)
    expect(
      await control.evaluate((node) => node.isConnected || node.outerHTML),
    ).toBe(true);
  await page.getByRole("button", { name: "Editorial" }).click();
  await expect(page.getByRole("button", { name: "Editorial" })).toBeEnabled();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "editorial");
  await page.getByLabel("Collapse sidebar").click();
  await expect(page.getByLabel("Expand sidebar")).toBeVisible();
  await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
  await page.getByLabel("Expand sidebar").click();
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByLabel("Menu", { exact: true }).click();
  await page.getByRole("link", { name: "Pico" }).first().click();
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await page.getByLabel("Profile").click();
  await page.getByText("Log out").click();
  await expect(page).toHaveURL(/login$/);
});
test("theme text contrast", async ({ page }) => {
  await page.goto("/");
  for (const theme of ["midnight", "sage", "editorial"]) {
    await page.evaluate(
      (value) => localStorage.setItem("pico.theme", value),
      theme,
    );
    await page.reload();
    const ratios = await page.evaluate(() => {
      const canvas = document.createElement("canvas").getContext("2d")!;
      function luminance(color: string) {
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        const rgb = Array.from(canvas.getImageData(0, 0, 1, 1).data)
          .slice(0, 3)
          .map((x) => x / 255)
          .map((x) =>
            x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
          );
        return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
      }
      const root = getComputedStyle(document.documentElement);
      const lum = (name: string) =>
        luminance(root.getPropertyValue("--" + name).trim());
      function ratio(a: string, b: string) {
        const x = lum(a) + 0.05,
          y = lum(b) + 0.05;
        return Math.max(x / y, y / x);
      }
      return ["background", "card"]
        .flatMap((bg) =>
          ["foreground", "secondary-text", "primary"].map((fg) =>
            ratio(bg, fg),
          ),
        )
        .concat(ratio("primary", "primary-foreground"));
    });
    expect(Math.min(...ratios), theme).toBeGreaterThanOrEqual(4.5);
  }
});
test("session expires with simulated API", async ({ page }) => {
  await page.route("**/api/markets/overview", (route) =>
    route.fulfill({ json: { source: "Example", stocks: [] } }),
  );
  await page.route("**/api/auth/login", (route) =>
    route.fulfill({
      json: {
        token: "test",
        expiresAt: new Date(Date.now() + 1200),
        user: { fullName: "Ada", email: "ada@example.com", theme: "sage" },
      },
    }),
  );
  await page.goto("/login");
  await page.locator("#email").fill("ada@example.com");
  await page.locator("#password").fill("test password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/dashboard$/);
  await expect(page.getByRole("status")).toContainText("session expired");
});

test("chart periods and explanations agree across themes", async ({ page }) => {
  await page.goto("/");
  const chart = page.locator("figure");
  for (const theme of ["midnight", "sage", "editorial"]) {
    await page.evaluate(
      (value) => localStorage.setItem("pico.theme", value),
      theme,
    );
    await page.reload();
    for (const [period, change, explanation] of [
      ["1D", "-2.26%", "opened at $115"],
      ["1W", "+2.18%", "week’s gain"],
      ["1M", "+12.40%", "started at $100"],
    ]) {
      const button = chart.getByRole("button", { name: period });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(chart).toContainText(change);
      await expect(chart).toContainText(explanation);
      await expect(chart.getByRole("img")).toHaveAccessibleName(
        /to \$112\.40$/,
      );
    }
  }
});

test("questions can be opened and closed from the keyboard", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Common questions" }).click();
  await expect(page.locator("#features h2")).toBeInViewport();
  const questions = page.locator("details");
  await expect(questions).toHaveCount(4);
  for (const question of await questions.all()) {
    const summary = question.locator("summary");
    await summary.press("Enter");
    await expect(question.locator("p")).toBeVisible();
    await summary.press("Space");
    await expect(question.locator("p")).toBeHidden();
  }
});

test("first visits follow the browser until a preference is saved", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme", "sage");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "midnight");
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "midnight");
  await page.evaluate(() => localStorage.setItem("pico.theme", "editorial"));
  await page.reload();
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveAttribute("data-theme", "editorial");
});

test("navigation stays visible on scroll", async ({ page }) => {
  await page.goto("/");
  const header = page.locator("header");
  for (const theme of ["midnight", "sage", "editorial"]) {
    await page.evaluate(
      (value) => localStorage.setItem("pico.theme", value),
      theme,
    );
    await page.reload();
    await expect(header).toBeVisible();
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 650 });
      await page.evaluate(() => window.scrollTo(0, 500));
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
      await expect(header).toBeInViewport({ ratio: 1 });
      await expect(header).toHaveCSS("backdrop-filter", "blur(12px)");
      await expect(header).toHaveCSS("box-shadow", /inset/);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(header).toHaveCSS("backdrop-filter", "none");
      await expect(header).toHaveCSS("box-shadow", "none");
    }
  }
});

test("markets search, chart ranges, throttling and recent visits", async ({
  page,
}) => {
  const quote = {
    company: {
      symbol: "AAPL",
      name: "Apple",
      sector: "Technology",
      about: "Test profile",
    },
    latest: {
      time: "2026-06-30T04:00:00Z",
      close: 110,
      open: 104,
      high: 111,
      low: 101,
      volume: 345,
    },
    previous: 100,
    trend: [95, 100, 110],
  };
  const data = {
    source: "Illustrative data",
    stocks: [
      quote,
      {
        ...quote,
        company: {
          symbol: "META",
          name: "Meta Platforms",
          sector: "Communication",
          aliases: ["Facebook", "Instagram"],
        },
      },
      {
        ...quote,
        company: { symbol: "VOO", name: "Vanguard S&P 500 ETF", sector: "ETF" },
      },
    ],
  };
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/login"))
      return route.fulfill({
        json: {
          token: "test",
          expiresAt: new Date(Date.now() + 60000),
          user: {
            fullName: "Ada",
            email: "ada@example.com",
            theme: "midnight",
          },
        },
      });
    if (url.pathname.endsWith("/search")) {
      const q = (url.searchParams.get("q") || "")
        .toLowerCase()
        .replaceAll(" ", "");
      const items = data.stocks
        .map((s) => s.company)
        .filter((c) => JSON.stringify(c).toLowerCase().includes(q));
      return route.fulfill({
        json: { items, total: items.length, page: 1, asOf: null },
      });
    }
    if (url.pathname.endsWith("/metrics"))
      return route.fulfill({
        json: {
          high: 125,
          low: 66,
          averageVolume: 300,
          fundamentals: {
            pe: 20,
            eps: 5,
            netMargin: 10,
            fetchedAt: "2025-01-02",
          },
        },
      });
    if (url.pathname.endsWith("/history")) {
      if (url.searchParams.get("range") === "1W")
        await new Promise((resolve) => setTimeout(resolve, 600));
      if (url.searchParams.get("range") === "1D")
        return route.fulfill({
          status: 429,
          headers: {
            "Retry-After": "11",
            "Access-Control-Expose-Headers": "Retry-After",
          },
        });
      return route.fulfill({
        json: {
          points: [
            { time: 1719792000, value: 100 },
            ...(url.searchParams.get("range") === "1W"
              ? [{ time: 1719835200, value: 120 }]
              : []),
            { time: 1719878400, value: 110 },
          ],
        },
      });
    }
    return route.fulfill({ json: data });
  });
  await page.goto("/login");
  await page.fill("#email", "ada@example.com");
  await page.fill("#password", "test password");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.getByRole("link", { name: "Markets", exact: true }).click();
  const field = page.getByLabel("Company, brand or ticker");
  await expect(page.getByText("3 listings")).toBeVisible();
  await field.fill("nonsense");
  await expect(page.getByText(/No matches/)).toBeVisible();
  await field.fill("FACE book");
  await expect(
    page.getByRole("link", { name: /Meta Platforms/ }),
  ).toContainText("Matched on Facebook");
  await field.fill("Vanguard");
  await expect(page.getByRole("link", { name: /VOO/ })).toBeVisible();
  await field.fill("apple");
  await page.getByRole("link", { name: /AAPL/ }).click();
  await expect(page.locator("canvas:visible").first()).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByText("1W", { exact: true }).click();
  await expect(page.getByLabel("Updating chart")).toBeVisible();
  await expect(
    page.locator(".price-chart canvas:visible").first(),
  ).toBeVisible();
  const moved = await page.evaluate(async () => {
    const canvas = await new Promise<HTMLCanvasElement>((resolve) => {
      function find() {
        const el =
          document.querySelector<HTMLCanvasElement>("canvas.chart-morph");
        if (el) resolve(el);
        else requestAnimationFrame(find);
      }
      find();
    });
    const before = canvas.toDataURL();
    await new Promise((resolve) => setTimeout(resolve, 200));
    return canvas.toDataURL() !== before;
  });
  expect(moved).toBe(true);
  await expect(page.locator(".chart-morph")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByText("1M", { exact: true }).click();
  await expect(page.locator(".chart-morph")).toHaveCount(0);
  await page.getByText("1D", { exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("11 seconds");
  await page.getByText("Lifetime", { exact: true }).click();
  await expect(page.getByText(/Earliest available/)).toBeVisible();
  const pe = page.getByRole("button", { name: "P/E ratio" });
  for (const theme of ["sage", "editorial", "midnight"]) {
    const accent = await page.evaluate((name) => {
      document.documentElement.dataset.theme = name;
      const probe = document.createElement("span");
      probe.style.color = "var(--primary)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    }, theme);
    await expect(pe.locator("svg")).toHaveCSS("color", accent);
  }
  const help = page.getByRole("dialog", { name: "P/E ratio" });
  await pe.hover();
  await expect(help).toContainText("price-to-earnings");
  await page.mouse.move(0, 0);
  await expect(help).toBeHidden();
  await pe.press("Enter");
  await expect(help).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(help).toBeHidden();
  await page.setViewportSize({ width: 375, height: 800 });
  await pe.click();
  await expect(help).toBeInViewport();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole("link", { name: "Pico" }).first().click();
  await expect(page.getByText("Recently viewed")).toBeVisible();
});

test("login waves respect reduced motion without visible controls", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/login");
  await page.setViewportSize({ width: 375, height: 667 });
  const art = await page.locator(".login-art").boundingBox();
  expect(art!.width).toBe(375);
  expect(art!.y + art!.height).toBeLessThanOrEqual(668);
  await expect(page.locator(".login-art button")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const waves = page.locator(".login-art canvas");
  await expect(waves).toBeVisible();
  const still = await waves.evaluate(async (canvas: HTMLCanvasElement) => {
    await new Promise(requestAnimationFrame);
    const before = canvas.toDataURL();
    await new Promise((resolve) => setTimeout(resolve, 150));
    return canvas.toDataURL() === before;
  });
  expect(still).toBe(true);
  await page.goto("/register");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".login-art")).toHaveCount(0);
});
test("session loader waits for restoration and keeps Settings on reload", async ({
  page,
}) => {
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/auth/session", async (route) => {
    await waiting;
    await route.fulfill({
      json: {
        token: "test",
        expiresAt: new Date(Date.now() + 60000),
        user: { fullName: "Ada", email: "ada@example.com", theme: "sage" },
      },
    });
  });
  await page.goto("/settings");
  await expect(
    page.getByRole("status", { name: "Checking session" }),
  ).toBeVisible();
  release();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await page.getByLabel("Collapse sidebar").click();
  await page.reload();
  await expect(page.getByLabel("Expand sidebar")).toBeVisible();
  await expect(page).toHaveURL(/settings$/);
});
