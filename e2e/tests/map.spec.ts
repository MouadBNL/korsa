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
