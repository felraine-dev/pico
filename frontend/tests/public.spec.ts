import { test, expect } from "@playwright/test";
test("guest navigation and protected routes", async ({ page }) => {
  await page.goto("/settings");
  await expect(page).toHaveURL(/login$/);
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
  await page.route("**/api/users/preferences", (route) =>
    route.fulfill({ json: route.request().postDataJSON() }),
  );
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/settings$/);
  await page.getByRole("button", { name: "Editorial" }).click();
  await expect(page.getByRole("button", { name: "Editorial" })).toBeEnabled();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "editorial");
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByLabel("Menu", { exact: true }).click();
  await page.getByRole("link", { name: "Dashboard" }).click();
  await page.getByLabel("Menu", { exact: true }).click();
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
