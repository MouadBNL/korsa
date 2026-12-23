/**
 * Seeing every station on the map, with the background service blocked as in every journey
 * (src/test.ts): pins, area buttons and limits must work without it. Station names come from
 * research/grands-taxis/rabat-sale-temara.geojson.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../src/test.ts";

// Movements jump instead of gliding, so an assertion never reads the map half way.
test.use({ contextOptions: { reducedMotion: "reduce" } });

/** The outermost stations of each area: when they are in view, so are the others. */
const EDGES = {
  Rabat: ["Unnamed station near Avenue Hassan II", "Unnamed station near Rue Melilia", "Taxis"],
  Salé: [
    "Unnamed station near Avenue Mohamed V",
    "Unnamed station near Avenue Sidi Mohammed",
    "Gare Grand Taxi",
  ],
  Témara: [
    "Station petits taxi Massira 1",
    "Station Grands Taxis Massira 1",
    "Petit Taxi Temara",
    "Grandes Taxis de Temara",
  ],
};

const stationMap = (page: Page) => page.getByRole("region", { name: "Station map" });
const pins = (page: Page) => stationMap(page).getByRole("button");
const pin = (page: Page, name: string) =>
  stationMap(page).getByRole("button", { name, exact: true });

/** How many of the pins are inside the map, not hidden past its edge. */
async function pinsInView(page: Page): Promise<number> {
  const map = await boxOf(stationMap(page));
  const boxes = await Promise.all((await pins(page).all()).map(boxOf));
  return boxes.filter(
    (box) =>
      box.x >= map.x &&
      box.y >= map.y &&
      box.x + box.width <= map.x + map.width &&
      box.y + box.height <= map.y + map.height,
  ).length;
}

async function boxOf(locator: Locator) {
  return (await locator.boundingBox()) ?? { x: Number.NaN, y: 0, width: 0, height: 0 };
}

test("opens on Rabat, and each area button brings its stations into view", async ({ page }) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  for (const name of EDGES.Rabat) await expect(pin(page, name)).toBeInViewport({ ratio: 1 });
  await expect(pin(page, "Petit Taxi Temara")).not.toBeInViewport();

  for (const area of ["Salé", "Témara", "Rabat"] as const) {
    await page.getByRole("button", { name: area, exact: true }).click();
    for (const name of EDGES[area]) await expect(pin(page, name)).toBeInViewport({ ratio: 1 });
  }

  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect.poll(() => pinsInView(page)).toBe(26);
});

test("every pin in view is reachable with the keyboard, and only those", async ({ page }) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);

  /** Tabs from the map through its pins, and counts them. */
  const tabThroughPins = async () => {
    await page.getByRole("region", { name: "Map", exact: true }).focus();
    const focusedPin = pins(page).and(page.locator(":focus"));
    let count = 0;
    await page.keyboard.press("Tab");
    while ((await focusedPin.count()) === 1 && count <= 26) {
      await expect(focusedPin).toHaveAccessibleName(/\S/);
      count += 1;
      await page.keyboard.press("Tab");
    }
    return count;
  };

  const inRabat = await pinsInView(page);
  expect(inRabat).toBeLessThan(26);
  expect(await tabThroughPins()).toBe(inRabat);

  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect.poll(() => pinsInView(page)).toBe(26);
  expect(await tabThroughPins()).toBe(26);
});

test("zooming in separates two stations that are close to each other", async ({ page }) => {
  await page.goto("/");
  const unnamed = pin(page, "Unnamed station near Avenue Ibn Rochd");
  const named = pin(page, "station des grands taxis");
  const overlap = async () => {
    const [a, b] = [await boxOf(unnamed), await boxOf(named)];
    return Math.abs(a.x - b.x) < a.width && Math.abs(a.y - b.y) < a.height;
  };
  await expect(named).toBeInViewport();
  expect(await overlap()).toBe(true);

  // The wheel zooms around the pointer, so the two stay in view.
  const { x, y, width, height } = await boxOf(named);
  await page.mouse.move(x + width / 2, y + height / 2);
  await expect(async () => {
    await page.mouse.wheel(0, -300);
    expect(await overlap()).toBe(false);
  }).toPass({ intervals: [100] });
  await expect(pins(page)).toHaveCount(26);
  // Neither covers the other: each takes its own click.
  await unnamed.click();
  await named.click();
});

test("panning and zooming out stop at the pilot area", async ({ page }) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  for (let press = 0; press < 12; press += 1) {
    await page.getByRole("button", { name: "Zoom out" }).click();
  }
  await expect.poll(() => pinsInView(page)).toBe(26);

  // The stations still span a fair part of the map: it has not shrunk to a country.
  const west = await boxOf(pin(page, "Petit Taxi Temara"));
  const east = await boxOf(pin(page, "Gare Grand Taxi"));
  const map = await boxOf(stationMap(page));
  expect(east.x - west.x).toBeGreaterThan(map.width / 8);

  await page.getByRole("region", { name: "Map", exact: true }).focus();
  for (const direction of ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"]) {
    for (let press = 0; press < 12; press += 1) await page.keyboard.press(direction);
    expect(await pinsInView(page)).toBe(26);
  }
});

test("says when the background can't load, and keeps the pins", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("The map background can’t load.");
  await expect(pins(page)).toHaveCount(26);
  await expect(page.getByRole("link", { name: /© OpenStreetMap contributors/ })).toBeVisible();
});

test("says when the browser can't draw a map", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("This browser can’t show the map.");
});

test("the legend presents a taxi type as a guess, and each pin says its own", async ({ page }) => {
  await page.goto("/");
  const legend = page.getByRole("list", { name: "Taxi type, guessed from the name" });
  await expect(legend.getByRole("listitem")).toHaveText(["Grand taxi", "Petit taxi", "Unknown"]);
  await expect(pin(page, "station des grands taxis")).toHaveAccessibleDescription(
    "Taxi type, guessed from the name Grand taxi",
  );
});

test.describe("at phone width", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const { language, locale, map, all, zoomIn, legend, missing } of [
    {
      language: "English",
      locale: "en-GB",
      map: "Station map",
      all: "All",
      zoomIn: "Zoom in",
      legend: "Taxi type, guessed from the name",
      missing: "The map background can’t load.",
    },
    {
      language: "French",
      locale: "fr-MA",
      map: "Carte des stations",
      all: "Tout",
      zoomIn: "Zoomer",
      legend: "Type de taxi, deviné d’après le nom",
      missing: "Le fond de carte ne se charge pas.",
    },
  ]) {
    test.describe(`in ${language}`, () => {
      test.use({ locale });

      test("shows every station without scrolling sideways", async ({ page }) => {
        await page.goto("/");
        await expect(page.getByRole("status")).toHaveText(missing);
        await page.getByRole("button", { name: all, exact: true }).tap();
        const pinsOnMap = page.getByRole("region", { name: map, exact: true }).getByRole("button");
        await expect(pinsOnMap).toHaveCount(26);
        for (const each of await pinsOnMap.all()) await expect(each).toBeInViewport({ ratio: 1 });
        await expect(page.getByRole("button", { name: zoomIn, exact: true })).toBeInViewport({
          ratio: 1,
        });
        await expect(page.getByRole("list", { name: legend })).toBeInViewport({ ratio: 1 });
        const contentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(contentWidth).toBeLessThanOrEqual(390);
      });
    });
  }
});
