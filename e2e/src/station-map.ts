/**
 * Finding the stations on the map and in the list, for the journeys. Station names come from
 * research/grands-taxis/rabat-sale-temara.geojson.
 */
import { expect, type Locator, type Page } from "@playwright/test";
import * as z from "zod";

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

export const stationMap = (page: Page) =>
  page.getByRole("region", { name: /^(Station map|Carte des stations)$/ });
export const pins = (page: Page) => stationMap(page).getByRole("button");
export const pin = (page: Page, name: string) =>
  stationMap(page).getByRole("button", { name, exact: true });

export const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

/** A browser that can't draw a map. For the next page load. */
export const withoutWebGL = (page: Page) =>
  page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });

/** The rows of the list, which holds the stations in view. */
export const rows = (page: Page) =>
  page.getByRole("list", { name: /^\d+ stations?( in view)?$/ }).getByRole("listitem");

/** The control in the row of a station, which opens its card. */
export const rowButton = (page: Page, name: string) =>
  rows(page)
    .filter({ has: page.getByText(name, { exact: true }) })
    .getByRole("button");

export const card = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

/** Zooms in around the second of two pins until neither covers the other, and the map has stopped. */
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
  // The zoom eases out after the last turn of the wheel. MapLibre puts a pin between pixels while
  // the map moves, and on a whole one once it has stopped.
  await expect.poll(async () => isOnWholePixel(await boxOf(second))).toBe(true);
}

const isOnWholePixel = ({ x, y, width, height }: Rectangle): boolean =>
  Number.isInteger(x + width / 2) && Number.isInteger(y + height / 2);

async function overlap(first: Locator, second: Locator): Promise<boolean> {
  const [a, b] = [await boxOf(first), await boxOf(second)];
  return Math.abs(a.x - b.x) < a.width && Math.abs(a.y - b.y) < a.height;
}

type Rectangle = Awaited<ReturnType<typeof boxOf>>;

const touch = (a: Rectangle, b: Rectangle): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const messageOver = (page: Page) => boxOf(page.getByRole("status"));

/** The names of the pins that a message over the map hides, all or part of them. */
export async function pinsCovered(page: Page): Promise<string[]> {
  const message = await messageOver(page);
  const names: string[] = [];
  for (const each of await pins(page).all()) {
    if (touch(await boxOf(each), message))
      names.push((await each.getAttribute("aria-label")) ?? "");
  }
  return names;
}

/** How many of the pins are inside the map, in sight: neither past its edge nor under a message. */
export async function pinsInView(page: Page): Promise<number> {
  const [map, message] = [await boxOf(stationMap(page)), await messageOver(page)];
  const boxes = await Promise.all((await pins(page).all()).map(boxOf));
  return boxes.filter(
    (box) =>
      box.x >= map.x &&
      box.y >= map.y &&
      box.x + box.width <= map.x + map.width &&
      box.y + box.height <= map.y + map.height &&
      !touch(box, message),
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

/** The file with MapLibre, which loads apart from the rest. */
export const MAP_CODE = /\/maplibre-[^/]*\.js$/;

/** The request for the stations. */
export const STATIONS = "/rpc/stations/list";

const Stations = z.object({ json: z.array(z.object({ id: z.string(), osmUrl: z.string() })) });

/** Korsa's ID of a station, from its OpenStreetMap record: every seeded database makes its own. */
export async function stationId(page: Page, osmRecord: string): Promise<string> {
  const response = await page.request.post(STATIONS);
  const { json: stations } = Stations.parse(await response.json());
  const ids = stations.filter(({ osmUrl }) => osmUrl.endsWith(`/${osmRecord}`)).map(({ id }) => id);
  expect(ids).toHaveLength(1);
  return ids.join();
}

/** Keeps the map's code from arriving until the function it returns is called. */
export const holdMapCode = (page: Page) => hold(page, MAP_CODE);

/** Keeps what the page asks for from arriving until the function it returns is called. */
export async function hold(page: Page, address: string | RegExp) {
  const held: (() => void)[] = [];
  await page.route(address, async (route) => {
    await new Promise<void>((resolve) => held.push(resolve));
    await route.continue();
  });
  return () => {
    expect(held).toHaveLength(1);
    for (const release of held) release();
  };
}

export type StationsOutage = {
  /** From now on the stations load again. */
  readonly end: () => Promise<void>;
  /** How many times the page has asked for the stations during the outage. */
  readonly requests: () => number;
};

/** The stations can't load from now on: the answer is a proxy's, whose API is down. */
export async function stopStations(page: Page): Promise<StationsOutage> {
  let requests = 0;
  await page.route(STATIONS, (route) => {
    requests += 1;
    return route.fulfill({ status: 502, contentType: "text/plain", body: "" });
  });
  return { end: () => page.unroute(STATIONS), requests: () => requests };
}
