/**
 * Finding the stations on the map and in the list, for the journeys. Station names come from
 * research/grands-taxis/rabat-sale-temara.geojson.
 */
import { expect, type Locator, type Page } from "@playwright/test";

/** The outermost stations of each area: when they are in view, so are the others. */
export const EDGES = {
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

export const stationMap = (page: Page) => page.getByRole("region", { name: "Station map" });
export const pins = (page: Page) => stationMap(page).getByRole("button");
export const pin = (page: Page, name: string) =>
  stationMap(page).getByRole("button", { name, exact: true });

/** The rows of the list, which holds the stations in view. */
export const rows = (page: Page) =>
  page.getByRole("list", { name: /^\d+ stations?( in view)?$/ }).getByRole("listitem");

/** The control in the row of a station, which opens its card. */
export const rowButton = (page: Page, name: string) =>
  rows(page)
    .filter({ has: page.getByText(name, { exact: true }) })
    .getByRole("button");

export const card = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

/** Zooms in around the second of two pins until neither covers the other. */
export async function zoomUntilApart(page: Page, first: Locator, second: Locator) {
  await expect(second).toBeInViewport();
  expect(await overlap(first, second)).toBe(true);
  // The wheel zooms around the pointer, so the two stay in view.
  const { x, y, width, height } = await boxOf(second);
  await page.mouse.move(x + width / 2, y + height / 2);
  await expect(async () => {
    await page.mouse.wheel(0, -300);
    expect(await overlap(first, second)).toBe(false);
  }).toPass({ intervals: [100] });
}

async function overlap(first: Locator, second: Locator): Promise<boolean> {
  const [a, b] = [await boxOf(first), await boxOf(second)];
  return Math.abs(a.x - b.x) < a.width && Math.abs(a.y - b.y) < a.height;
}

/** How many of the pins are inside the map, not hidden past its edge. */
export async function pinsInView(page: Page): Promise<number> {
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

export async function boxOf(locator: Locator) {
  return (await locator.boundingBox()) ?? { x: Number.NaN, y: 0, width: 0, height: 0 };
}

/** The names of the stations whose position is inside the map, in the order of the source. */
export async function namesOnMap(page: Page): Promise<string[]> {
  const map = await boxOf(stationMap(page));
  const names: string[] = [];
  for (const each of await pins(page).all()) {
    const { x, y, width, height } = await boxOf(each);
    const [across, down] = [x + width / 2 - map.x, y + height / 2 - map.y];
    if (across < 0 || across > map.width || down < 0 || down > map.height) continue;
    names.push((await each.getAttribute("aria-label")) ?? "");
  }
  return names;
}
