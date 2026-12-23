/**
 * Finding the stations on the map, for the journeys. Station names come from
 * research/grands-taxis/rabat-sale-temara.geojson.
 */
import type { Locator, Page } from "@playwright/test";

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
