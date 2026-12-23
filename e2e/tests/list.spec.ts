/**
 * Browsing the list of the stations in view, which follows the map. Station names come from
 * research/grands-taxis/rabat-sale-temara.geojson.
 */
import type { Page } from "@playwright/test";
import {
  boxOf,
  card,
  EDGES,
  namesOnMap,
  pin,
  pins,
  pinsInView,
  rowButton,
  rows,
  stationMap,
} from "../src/station-map.ts";
import { expect, test } from "../src/test.ts";

// Movements jump instead of gliding, so an assertion never reads the map half way.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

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

for (const { language, locale, type } of [
  { language: "English", locale: "en-GB", type: "Grand taxi" },
  { language: "French", locale: "fr-MA", type: "Grand taxi" },
]) {
  test.describe(`in ${language}`, () => {
    test.use({ locale });

    test("an Arabic name is shown unchanged, from right to left", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("button", { name: "Taxis", exact: true })).toBeVisible();
      await press(page, "Salé");
      const row = page.getByRole("listitem").filter({ hasText: "موقف الطاكسيات الكبيرة - تالوين" });
      await expect(row).toContainText(type);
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

/** Keeps the map's code from arriving until the function it returns is called. */
async function holdMapCode(page: Page) {
  const held: (() => void)[] = [];
  await page.route(/\/maplibre-[^/]*\.js$/, async (route) => {
    await new Promise<void>((resolve) => held.push(resolve));
    await route.continue();
  });
  return () => {
    expect(held).toHaveLength(1);
    for (const release of held) release();
  };
}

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
  await expect(page).toHaveURL(/lat=33\.92\d+&lng=-6\.9\d+&z=[\d.]+&station=way%2F744600047$/);
});

test("the list has every station when the browser can't draw a map", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("This browser can’t show the map.");
  await expect(page.getByRole("list", { name: "26 stations", exact: true })).toBeVisible();
  await expect(rows(page)).toHaveCount(26);
});

test.describe("on a short phone", () => {
  test.use({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });

  test("an area button comes as close as the map allows, clear of the zoom buttons", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(pins(page)).toHaveCount(26);
    // Its 13, and none of Salé or Témara.
    await expect(rows(page)).toHaveCount(13);
    const zoomOut = await boxOf(page.getByRole("button", { name: "Zoom out" }));
    const map = await boxOf(stationMap(page));
    for (const [area, names] of [
      ...Object.entries(EDGES),
      ["All", Object.values(EDGES).flat()] as const,
    ]) {
      await page.getByRole("button", { name: area, exact: true }).tap();
      for (const name of names) {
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
