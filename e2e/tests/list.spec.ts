/**
 * Browsing the list of the stations in view, which follows the map. Station names come from
 * research/grands-taxis/rabat-sale-temara.geojson.
 */
import type { Page } from "@playwright/test";
import { hold, holdMapCode, MAP_CODE, stationId, STATIONS } from "../src/requests.ts";
import {
  boxOf,
  card,
  EDGES,
  namesOnMap,
  pin,
  pins,
  pinsCovered,
  pinsInView,
  press,
  rowButton,
  rows,
  stationMap,
  withoutWebGL,
} from "../src/station-map.ts";
import { expect, test } from "../src/test.ts";

// Movements jump instead of gliding, so an assertion never reads the map half way.
test.use({ contextOptions: { reducedMotion: "reduce" } });

/** The list holds the stations a person can see on the map, and no other. */
async function expectListToMatchMap(page: Page) {
  await expect(async () => {
    const names = await namesOnMap(page);
    await expect(rows(page)).toHaveCount(names.length, { timeout: 500 });
    await expect(rows(page)).toContainText(names, { timeout: 500 });
  }).toPass({ timeout: 5000 });
}

test("the list follows the map", async ({ page }) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  await press(page, "All");
  await expect(rows(page)).toHaveCount(26);

  await press(page, "Zoom in");
  await press(page, "Zoom in");
  await expect.poll(() => rows(page).count()).toBeLessThan(26);
  await expectListToMatchMap(page);

  await press(page, "Zoom out");
  await press(page, "Zoom out");
  await expect(rows(page)).toHaveCount(26);

  await press(page, "Témara");
  await expect(rows(page)).toHaveText([
    /^Station Grands Taxis Massira 1\s*Grand taxi$/,
    /^Station petits taxi Massira 1\s*Petit taxi$/,
    /^Petit Taxi Temara\s*Petit taxi$/,
    /^Grandes Taxis de Temara\s*Grand taxi$/,
  ]);
});

test("an area without a station says so, and zooming out brings them back", async ({ page }) => {
  await page.goto("/");
  await expect(rows(page)).not.toHaveCount(26);
  // Rabat's middle, where the map zooms to, is between its stations.
  await expect(async () => {
    await press(page, "Zoom in");
    await expect(rows(page)).toHaveCount(0, { timeout: 200 });
  }).toPass({ intervals: [100] });
  await expect(page.getByRole("region", { name: "No station in view" })).toContainText(
    "Zoom out or move the map to find one.",
  );

  await press(page, "All");
  await expect(rows(page)).toHaveCount(26);
  await expect(page.getByText("Zoom out or move the map")).toBeHidden();
});

for (const { language, locale, heading, guess, unknown } of [
  {
    language: "English",
    locale: "en-GB",
    heading: /^\d+ stations in view$/,
    guess: "Taxi type, guessed from the name Grand taxi",
    unknown: "Unknown taxi type",
  },
  {
    language: "French",
    locale: "fr-MA",
    heading: /^\d+ stations visibles$/,
    guess: "Type de taxi, deviné d’après le nom Grand taxi",
    unknown: "Type de taxi inconnu",
  },
]) {
  test.describe(`in ${language}`, () => {
    test.use({ locale });

    test("an Arabic name is shown unchanged, from right to left", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("button", { name: "Taxis", exact: true })).toBeVisible();
      await press(page, "Salé");
      const row = page.getByRole("listitem").filter({ hasText: "موقف الطاكسيات الكبيرة - تالوين" });
      await expect(row).toContainText("Grand taxi");
      // The type is a guess, as on the pin.
      await expect(row.getByRole("button")).toHaveAccessibleDescription(guess);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      await expect(page.getByRole("listitem").filter({ hasText: unknown })).not.toHaveCount(0);
      const name = row.getByText("موقف الطاكسيات الكبيرة - تالوين", { exact: true });
      await expect(name).toHaveCSS("direction", "rtl");
      await expect(row).toHaveCSS("direction", "ltr");
    });
  });
}

test("a station without a name is told apart from its neighbour by its street", async ({
  page,
}) => {
  await page.goto("/");
  await expect(rows(page).filter({ hasText: "Unnamed station near Avenue Ibn Rochd" })).toHaveText(
    /Unknown taxi type$/,
  );
  await expect(rows(page).filter({ hasText: "station des grands taxis" })).toHaveText(
    /Grand taxi$/,
  );
});

test("while the stations load, nothing says that there are none", async ({ page }) => {
  const release = await hold(page, STATIONS);
  const asked = page.waitForRequest((request) => request.url().endsWith(STATIONS));
  await page.goto(`/?station=${await stationId(page, "way/744600047")}`);
  await asked;
  await expect(page.getByRole("link", { name: "System status" })).toBeVisible();
  // Long enough for anything that should not be there to show.
  await page.waitForTimeout(500);
  await expect(page.getByText(/no station|zoom out or move|\b0 stations/i)).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);

  release();
  await expect(pins(page)).toHaveCount(26);
  await expect(card(page, "Taxis Kamra")).toBeVisible();
});

test("the list does not wait for the map's code", async ({ page }) => {
  const release = await holdMapCode(page);
  await page.goto("/");
  await expect(rows(page)).toHaveCount(26);
  await expect(pins(page)).toHaveCount(0);

  release();
  await expect(pins(page)).toHaveCount(26);
  await expectListToMatchMap(page);
});

test("an area button pressed before the map's code has loaded decides where it opens", async ({
  page,
}) => {
  const release = await holdMapCode(page);
  await page.goto("/");
  await expect(rows(page)).toHaveCount(26);
  await press(page, "Salé");
  await press(page, "Témara");
  // A station opened meanwhile doesn't take the map elsewhere either.
  await rowButton(page, "Taxis Kamra").click();
  await expect(card(page, "Taxis Kamra")).toBeVisible();

  release();
  await expect(pins(page)).toHaveCount(26);
  await expect(rows(page)).toHaveCount(4);
  for (const name of EDGES["Témara"]) await expect(pin(page, name)).toBeInViewport({ ratio: 1 });
  await expect(card(page, "Taxis Kamra")).toBeVisible();
  // The address says where it opened.
  const id = await stationId(page, "way/744600047");
  await expect(page).toHaveURL(
    new RegExp(`lat=33\\.92\\d+&lng=-6\\.9\\d+&z=[\\d.]+&station=${id}$`),
  );
});

test("Korsa says when the map's code did not load, and lists every station", async ({ page }) => {
  await page.route(MAP_CODE, (route) => route.abort());
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText(
    "The map couldn’t load. Check your connection, then reload the page.",
  );
  await expect(rows(page)).toHaveCount(26);
  await rowButton(page, "Taxis Kamra").click();
  await expect(card(page, "Taxis Kamra")).toBeVisible();

  await page.unroute(MAP_CODE);
  await page.reload();
  await expect(pins(page)).toHaveCount(26);
});

test("the list has every station when the browser can't draw a map", async ({ page }) => {
  await withoutWebGL(page);
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("This browser can’t show the map.");
  await expect(page.getByRole("list", { name: "26 stations", exact: true })).toBeVisible();
  await expect(rows(page)).toHaveCount(26);
});

test.describe("on a short phone", () => {
  test.use({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });

  test("an area button comes as close as the map allows, clear of what is over the map", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(pins(page)).toHaveCount(26);
    await expect(page.getByRole("status")).toHaveText("The map background can’t load.");
    // Its 13, and none of Salé or Témara.
    await expect(rows(page)).toHaveCount(13);
    const zoomOut = await boxOf(page.getByRole("button", { name: "Zoom out" }));
    const map = await boxOf(stationMap(page));
    for (const [area, names] of [
      ...Object.entries(EDGES),
      ["All", Object.values(EDGES).flat()] as const,
    ]) {
      await page.getByRole("button", { name: area, exact: true }).tap();
      const covered = await pinsCovered(page);
      for (const name of names) {
        expect(covered).not.toContain(name);
        const { x, y, height } = await boxOf(pin(page, name));
        expect(x).toBeGreaterThan(zoomOut.x + zoomOut.width);
        expect(y).toBeGreaterThan(map.y + 5);
        expect(y + height).toBeLessThan(map.y + map.height - 20);
      }
    }
  });
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 390, height: 664 },
  // Small, and held sideways: the page grows taller than the screen, to keep a map worth having.
  { width: 568, height: 320 },
]) {
  test.describe(`on a phone, ${String(viewport.width)} x ${String(viewport.height)}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });

    test("the area buttons work with the list below the map", async ({ page }) => {
      await page.goto("/");
      await expect(pins(page)).toHaveCount(26);
      for (const area of ["Salé", "Témara", "Rabat"] as const) {
        await page.getByRole("button", { name: area, exact: true }).tap();
        for (const name of EDGES[area]) {
          await expect(pin(page, name)).toBeInViewport({ ratio: 1 });
          await expect(rows(page).filter({ hasText: name })).not.toHaveCount(0);
        }
      }
      await page.getByRole("button", { name: "All", exact: true }).tap();
      await expect.poll(() => pinsInView(page)).toBe(26);
      await expect(rows(page)).toHaveCount(26);

      const list = await boxOf(page.getByRole("region", { name: "26 stations in view" }));
      const map = await boxOf(stationMap(page));
      expect(list.y).toBeGreaterThanOrEqual(map.y + map.height);

      // The list scrolls on its own: the map stays where it is.
      const last = rows(page).last();
      await expect(last).not.toBeInViewport();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport({ ratio: 0.9 });
      expect(await pinsInView(page)).toBe(26);
      const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(contentWidth).toBeLessThanOrEqual(viewport.width);
    });
  });
}
