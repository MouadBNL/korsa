/**
 * Reading Korsa in English or French: the first visit follows the browser, the switcher changes
 * every text at once (a failure message and the time included) and the choice survives a reload.
 */
import { pins } from "../src/station-map.ts";
import { expect, test } from "../src/test.ts";

test.describe("a browser set to French", () => {
  test.use({ locale: "fr-MA" });

  test("opens Korsa in French, with French times", async ({ page }) => {
    await page.goto("/system");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    const status = page.getByRole("region", { name: "État du système" }).getByRole("status");
    await expect(status).toHaveText(/L’API fonctionne\..*Heure du serveur : \d\d:\d\d:\d\d$/);
    await expect(page.getByRole("radiogroup", { name: "Thème" })).toBeVisible();
  });

  test("says in French that a page does not exist, with a way back to the map", async ({
    page,
  }) => {
    await page.goto("/nowhere");
    await expect(page.getByText("Cette page n’existe pas.")).toBeVisible();
    await page.getByRole("link", { name: "Retour à la carte" }).click();
    await expect(pins(page)).toHaveCount(26);
  });

  test("says in French that a page did not load, with a way back to the map", async ({ page }) => {
    await page.route(/\/system-[^/]*\.js$/, (route) => route.abort());
    await page.goto("/");
    await page.getByRole("link", { name: "État du système" }).click();
    await expect(page.getByRole("alert")).toHaveText(
      "Cette page n’a pas pu s’ouvrir. Vérifiez votre connexion, puis réessayez.",
    );
    await page.getByRole("link", { name: "Retour à la carte" }).click();
    await expect(pins(page)).toHaveCount(26);
  });
});

test.describe("a browser set to neither English nor French", () => {
  test.use({ locale: "de-DE" });

  test("opens Korsa in English", async ({ page }) => {
    await page.goto("/system");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const status = page.getByRole("region", { name: "System status" }).getByRole("status");
    await expect(status).toHaveText(/Server time \d?\d:\d\d:\d\d [AP]M$/);
  });
});

test.describe("at phone width", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("switches language with the keyboard, failure message included, and remembers it", async ({
    page,
  }) => {
    await page.route("**/rpc/**", (route) => route.abort());
    await page.goto("/system");
    await expect(page.getByText("The API does not answer.")).toBeVisible();

    const french = page.getByRole("button", { name: "Français" });
    for (const _ of ["back to the map", "English", "Français"]) await page.keyboard.press("Tab");
    await expect(french).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByText("L’API ne répond pas.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Vérifier à nouveau" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Sombre" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(french).toHaveAttribute("aria-pressed", "true");
    const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(contentWidth).toBeLessThanOrEqual(390);

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByText("L’API ne répond pas.")).toBeVisible();
  });
});
