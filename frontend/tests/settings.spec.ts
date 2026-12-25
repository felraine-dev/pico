import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("save settings and revoke sessions", async ({ page }) => {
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

  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  const nav = page.getByRole("navigation", { name: "Settings sections" });
  await nav.getByText("Profile").click();
  await page.getByLabel("Full name").fill("Ada Example");
  await page.getByText("Save changes").click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Full name")).toHaveValue("Ada Example");
  await nav.getByText("Notifications").click();
  await page.getByLabel(/Daily moves/).uncheck();
  await page.getByText("Save changes").click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/Daily moves/)).not.toBeChecked();
  await nav.getByText("Language & region").click();
  for (const [code, heading, market, save] of [
    ["es", "Configuración", "Mercados", "Guardar cambios"],
    ["fil", "Mga setting", "Mga merkado", "I-save ang mga pagbabago"],
  ]) {
    await page.locator('select:has(option[value="fil"])').selectOption(code);
    await page
      .getByRole("button", { name: /Save changes|Guardar cambios/ })
      .click();
    await expect(
      page.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", code);
    await expect(
      page.getByRole("link", { name: market, exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: save })).toBeVisible();
  }
  await page.getByLabel("Wika ng interface").selectOption("fr");
  await page.getByText("I-save ang mga pagbabago").click();
  await expect(page.getByRole("heading", { name: "Paramètres" })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Langue de l’interface")).toHaveValue("fr");
  await expect(page.getByLabel("Format des dates et des nombres")).toHaveValue(
    "en-US",
  );
  await expect(
    page.getByRole("link", { name: "Marchés", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByRole("button", { name: "Profil", exact: true }).click();
  await page.getByRole("link", { name: "Paramètres" }).click();
  await page
    .getByLabel("Rubrique des paramètres", { exact: true })
    .selectOption("Language & region");
  await page.getByLabel("Langue de l’interface").selectOption("en");
  await page.getByText("Enregistrer les modifications").click();
  await page
    .getByRole("combobox", { name: "Settings section", exact: true })
    .selectOption("Security");
  await expect(page.getByText("This session")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  page.once("dialog", (d) => d.accept());
  await page.getByText("Sign out everywhere").click();
  await expect(page).toHaveURL(/login/);
});
