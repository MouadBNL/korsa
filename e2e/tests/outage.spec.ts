/**
 * The stations can't load, or can't be refreshed: Korsa says so only when it has none to show, and
 * recovers without a page refresh. Station names and OpenStreetMap records come from
 * research/grands-taxis/rabat-sale-temara.geojson.
 */
import type { Page } from "@playwright/test";
import { STATIONS, stationId, stopStations } from "../src/requests.ts";
import { card, pin, pins, rows } from "../src/station-map.ts";
import { expect, test } from "../src/test.ts";

// Movements jump instead of gliding, so an assertion never reads the map half way.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const KAMRA = "Taxis Kamra";
/** Témara, away from where the map opens by itself, with a station of Témara open. */
const linkToKamra = async (page: Page) =>
  `/?lat=33.92409&lng=-6.91384&z=13.5&station=${await stationId(page, "way/744600047")}`;

/** The rider comes back to the tab, and Korsa refreshes what is old. */
const returnToTab = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));

for (const { language, locale, message, tryAgain } of [
  {
    language: "English",
    locale: "en-GB",
    message: "Korsa can’t load the stations right now.",
    tryAgain: "Try again",
  },
  {
    language: "French",
    locale: "fr-MA",
    message: "Korsa n’arrive pas à charger les stations pour le moment.",
    tryAgain: "Réessayer",
  },
]) {
  test.describe(`in ${language}`, () => {
    test.use({ locale });

    test("stations that can't load come back on request, where the link says", async ({ page }) => {
      const link = await linkToKamra(page);
      const outage = await stopStations(page);
      await page.goto(link);
      await expect(page.getByRole("alert")).toHaveText(message);
      await expect(pins(page)).toHaveCount(0);
      await expect(page.getByRole("listitem")).toHaveCount(0);

      await outage.end();
      await page.getByRole("button", { name: tryAgain }).click();
      await expect(pins(page)).toHaveCount(26);
      await expect(card(page, KAMRA)).toBeFocused();
      await expect(pin(page, "Petit Taxi Temara")).toBeInViewport({ ratio: 1 });
      await expect(page).toHaveURL(link);
      await expect(page.getByRole("alert")).toHaveCount(0);
    });
  });
}

test("a connection lost while the stations load is said, and they come once it is back", async ({
  page,
  context,
}) => {
  const outage = await stopStations(page);
  await page.goto("/", { waitUntil: "commit" });
  await expect.poll(outage.requests).toBe(1);
  // Before Korsa asks a second time.
  await context.setOffline(true);
  await expect(page.getByRole("alert")).toHaveText("Korsa can’t load the stations right now.");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toBeVisible();

  await outage.end();
  await context.setOffline(false);
  await expect(pins(page)).toHaveCount(26);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("an API that never answers counts as one that is down", async ({ page }) => {
  await page.clock.install();
  let requests = 0;
  // It takes the request, and that is all.
  await page.route(STATIONS, () => {
    requests += 1;
  });
  await page.goto("/");
  await expect.poll(() => requests).toBe(1);
  await expect(page.getByRole("alert")).toHaveCount(0);

  // Korsa gives up after 8 seconds, waits for one, and asks once more.
  await page.clock.runFor(9_000);
  await expect.poll(() => requests).toBe(2);
  await page.clock.runFor(8_000);
  await expect(page.getByRole("alert")).toHaveText("Korsa can’t load the stations right now.");

  await page.unroute(STATIONS);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(pins(page)).toHaveCount(26);
});

test.describe("stations that come back by themselves", () => {
  test("leave the focus where the rider has moved it since trying again", async ({ page }) => {
    const outage = await stopStations(page);
    await page.goto("/");
    const button = page.getByRole("button", { name: "Try again" });
    await button.click();
    // Once for the page, once for the button, and each a second time.
    await expect.poll(outage.requests).toBe(4);
    await expect(button).toBeEnabled();
    const link = page.getByRole("link", { name: "System status" });
    await link.focus();

    await outage.end();
    await returnToTab(page);
    await expect(pins(page)).toHaveCount(26);
    await expect(link).toBeFocused();
  });

  test("take over the focus from the button, though it was not pressed", async ({ page }) => {
    const outage = await stopStations(page);
    await page.goto("/");
    const button = page.getByRole("button", { name: "Try again" });
    await expect.poll(outage.requests).toBe(2);
    await expect(button).toBeEnabled();
    await button.focus();

    await outage.end();
    await returnToTab(page);
    await expect(pins(page)).toHaveCount(26);
    await expect(page.getByRole("heading", { name: "13 stations in view" })).toBeFocused();
  });
});

test("stations on screen stay when refreshing them fails", async ({ page }) => {
  await page.goto(await linkToKamra(page));
  await expect(card(page, KAMRA)).toBeVisible();
  await expect(pins(page)).toHaveCount(26);
  const names = await rows(page).allTextContents();
  expect(names).toHaveLength(4);

  const outage = await stopStations(page);
  // The rider comes back to the tab after a minute.
  await page.clock.setSystemTime(Date.now() + 60_000);
  await returnToTab(page);
  // Korsa asks twice before it gives up.
  await expect.poll(outage.requests).toBe(2);
  // Long enough for anything that should not be there to show.
  await page.waitForTimeout(500);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(card(page, KAMRA)).toBeVisible();
  await expect(pins(page)).toHaveCount(26);
  expect(await rows(page).allTextContents()).toEqual(names);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the keyboard can try again until the stations are back", async ({ page }) => {
    const outage = await stopStations(page);
    await page.goto("/");
    const message = page.getByRole("alert");
    await expect(message).toBeInViewport({ ratio: 1 });
    const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(contentWidth).toBeLessThanOrEqual(390);

    const button = page.getByRole("button", { name: "Try again" });
    for (const _ of ["System status", "English", "Français", "Try again"])
      await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await expect(button).toBeInViewport({ ratio: 1 });
    for (const _ of ["once", "twice"]) {
      const before = outage.requests();
      await page.keyboard.press("Enter");
      // The message stays while Korsa asks again, and after.
      await expect.poll(outage.requests).toBeGreaterThan(before);
      await expect(message).toBeVisible({ timeout: 100 });
      await expect(button).toBeEnabled();
      await expect(button).toBeFocused();
    }

    await outage.end();
    await page.keyboard.press("Enter");
    await expect(pins(page)).toHaveCount(26);
    // The button is gone: the focus is on what came in its place.
    await expect(page.getByRole("heading", { name: "13 stations in view" })).toBeFocused();
  });
});
