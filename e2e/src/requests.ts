/**
 * What the page asks the server for, for the journeys: asking for it too, holding it back, making it
 * fail.
 */
import { expect, type Page } from "@playwright/test";
import * as z from "zod";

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
