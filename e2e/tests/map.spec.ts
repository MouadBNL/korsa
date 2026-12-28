/**
 * Seeing every station on the map, with the background service blocked as in every journey
 * (src/test.ts): pins, area buttons and limits must work without it. Station names come from
 * research/grands-taxis/rabat-sale-temara.geojson.
 */
import {
  boxOf,
  EDGES,
  pin,
  pins,
  pinsCovered,
  pinsInView,
  rows,
  stationMap,
  withoutWebGL,
  zoomUntilApart,
} from "../src/station-map.ts";
import { expect, test } from "../src/test.ts";

// Movements jump instead of gliding, so an assertion never reads the map half way.
test.use({ contextOptions: { reducedMotion: "reduce" } });

test("opens on Rabat, and each area button brings its stations into view", async ({ page }) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  for (const name of EDGES.Rabat) await expect(pin(page, name)).toBeInViewport({ ratio: 1 });
  await expect(pin(page, "Petit Taxi Temara")).not.toBeInViewport();

  const areas = page.getByRole("group", { name: "Move the map to" }).getByRole("button");
  await expect(areas).toHaveText(["Rabat", "Salé", "Témara", "All"]);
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
  await zoomUntilApart(page, unnamed, named);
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

test.describe("gliding", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("an area button brings its stations into view though the map changes size on the way", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(pins(page)).toHaveCount(26);
    // All in the page: on a slow machine the glide would be over before the window changed.
    await page
      .getByRole("button", { name: "All", exact: true })
      .evaluate(async (button: HTMLElement) => {
        button.click();
        await new Promise((resolve) => setTimeout(resolve, 200));
        document.body.style.width = "50%";
      });
    await expect.poll(() => pinsInView(page)).toBe(26);
    await expect(rows(page)).toHaveCount(26);
  });
});

test("says when the background can't load, and keeps the pins", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("The map background can’t load.");
  await expect(pins(page)).toHaveCount(26);
  await expect(page.getByRole("link", { name: /© OpenStreetMap contributors/ })).toBeVisible();
});

test("says when the browser can't draw a map", async ({ page }) => {
  await withoutWebGL(page);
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
        expect(await pinsCovered(page)).toEqual([]);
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
