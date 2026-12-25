import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [path, width, theme, language] of [
  ["/", 375, "midnight", "en"],
  ["/login", 320, "sage", "en"],
  ["/register", 1280, "editorial", "en"],
  ["/settings", 320, "midnight", "fil"],
  ["/planner", 375, "editorial", "fr"],
  ["/markets", 768, "sage", "es"],
  ["/assistant", 320, "midnight", "es"],
  ["/settings", 1280, "sage", "fr"],
] as const) {
  test(`layout and accessibility ${path} ${width} ${language}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(
      (value) => localStorage.setItem("pico.theme", value),
      theme,
    );
    await page.route("**/api/**", (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/auth/session") {
        if (language === "en") return route.fulfill({ status: 204 });
        return route.fulfill({
          json: {
            token: "test",
            expiresAt: new Date(Date.now() + 60000),
            user: {
              theme,
              language,
              locale: "en-US",
              fullName: "Test",
              email: "test@example.com",
            },
          },
        });
      }
      if (url.pathname === "/api/markets/search")
        return route.fulfill({
          json: { items: [], total: 0, page: 1, asOf: null },
        });
      return route.fulfill({
        json: { source: "Example", watches: [], notices: [], stocks: [] },
      });
    });
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.evaluate(() => document.fonts.ready);
    if (path === "/assistant") {
      const height = await page.evaluate(
        () => document.documentElement.scrollHeight,
      );
      const ask = page.getByRole("button", {
        name: "¿Cómo funcionan las alertas?",
      });
      for (let i = 0; i < 4; i++) await ask.click();
      const history = page.getByRole("log");
      await expect(history).toContainText("Pico revisa");
      expect(
        await history.evaluate(
          (el) => el.clientHeight >= 96 && el.scrollHeight > el.clientHeight,
        ),
      ).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollHeight),
      ).toBe(height);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect.soft(overflow).toBeLessThanOrEqual(1);
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      report.violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.target.join(" ")).slice(0, 4),
      ]),
    ).toEqual([]);
  });
}
