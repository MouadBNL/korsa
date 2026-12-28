/**
 * Sharing what is on screen: the address holds the map position and the open station, and nothing
 * else. Station names and OpenStreetMap records come from
 * research/grands-taxis/rabat-sale-temara.geojson.
 */
import type { Page } from "@playwright/test";
import { holdMapCode, stationId } from "../src/requests.ts";
import {
  boxOf,
  card,
  EDGES,
  pin,
  pins,
  press,
  rowButton,
  rows,
  stationMap,
  withoutWebGL,
  zoomUntilApart,
} from "../src/station-map.ts";
import { expect, test } from "../src/test.ts";

// Movements jump instead of gliding, so an assertion never reads the map half way.
test.use({ contextOptions: { reducedMotion: "reduce" } });

const KAMRA = "Taxis Kamra";
/** Its OpenStreetMap record, which identified it in the links of phase 01. */
const KAMRA_RECORD = "way/744600047";

async function open(page: Page, address: string) {
  await page.goto(address);
  await expect(pins(page)).toHaveCount(26);
  await expect(page).toHaveURL(/[?&]lat=/);
}

const FAR_APART = ["Petit Taxi Temara", "Gare Grand Taxi"] as const;
const CLOSE = ["Unnamed station near Avenue Ibn Rochd", "station des grands taxis"] as const;

/** Where two stations are on the map: the same places mean the same position and zoom. */
async function places(page: Page, [first, second]: readonly [string, string] = FAR_APART) {
  const map = await boxOf(stationMap(page));
  const boxes = [await boxOf(pin(page, first)), await boxOf(pin(page, second))];
  return boxes.flatMap(({ x, y, width, height }) => [
    x + width / 2 - map.x,
    y + height / 2 - map.y,
  ]);
}

/** Within a few pixels: the address rounds the position. */
async function expectPlaces(
  page: Page,
  expected: readonly number[],
  stations: readonly [string, string] = FAR_APART,
) {
  await expect(async () => {
    const actual = await places(page, stations);
    for (const [index, value] of expected.entries()) {
      expect(Math.abs((actual[index] ?? Number.NaN) - value)).toBeLessThan(5);
    }
  }).toPass({ timeout: 5000 });
}

/** Waits for the map to rest: only then does the address follow it. */
async function settled(page: Page) {
  await expect(async () => {
    const before = page.url();
    await page.waitForTimeout(400);
    expect(page.url()).toBe(before);
  }).toPass();
}

const zoomOf = (address: string) => Number(new URL(address).searchParams.get("z"));

const historyLength = (page: Page) => page.evaluate(() => history.length);

test("a copied address opens the same map and the same card in a new tab", async ({
  page,
  context,
}) => {
  await open(page, "/");
  await rowButton(page, KAMRA).click();
  await expect(card(page, KAMRA)).toBeVisible();
  // Opening it moved nothing, so neither does the link: it shows Rabat, not the station up close.
  const inRabat = await context.newPage();
  await open(inRabat, page.url());
  await expect(card(inRabat, KAMRA)).toBeFocused();
  await expectPlaces(inRabat, await places(page));

  await zoomUntilApart(page, pin(page, CLOSE[0]), pin(page, CLOSE[1]));
  await pin(page, "station des grands taxis").click();
  const id = await stationId(page, "way/845666997");
  await expect(page).toHaveURL(new RegExp(`station=${id}$`));
  await settled(page);
  const closer = await context.newPage();
  await open(closer, page.url());
  await expect(card(closer, "station des grands taxis")).toBeVisible();
  await expect(pin(closer, "station des grands taxis")).toHaveAttribute("aria-current", "true");
  await expectPlaces(closer, await places(page, CLOSE), CLOSE);
  await expect(rows(closer)).toHaveCount(await rows(page).count());
  // Reading the link did not rewrite it.
  expect(closer.url()).toBe(page.url());

  // Opened by a link there is no pin or row to go back to but the station's own row.
  await closer.keyboard.press("Escape");
  await expect(rowButton(closer, "station des grands taxis")).toBeFocused();
});

for (const { screen, viewport } of [
  { screen: "a computer", viewport: { width: 1280, height: 800 } },
  { screen: "a phone", viewport: { width: 390, height: 844 } },
]) {
  test.describe(`on ${screen}`, () => {
    test.use({ viewport });

    test("a card opened by a link is where a press would have opened it", async ({ page }) => {
      await open(page, "/");
      await rowButton(page, KAMRA).click();
      await expect(card(page, KAMRA)).toBeVisible();
      // Its opening moves it on a phone, unless motion is reduced, as here.
      const pressed = await boxOf(card(page, KAMRA));
      const map = await boxOf(stationMap(page));
      expect(pressed.y).toBeGreaterThanOrEqual(map.y);

      await page.goto(page.url());
      await expect(card(page, KAMRA)).toBeFocused();
      expect(await boxOf(card(page, KAMRA))).toEqual(pressed);
    });
  });
}

test("reloading keeps the view", async ({ page }) => {
  await open(page, "/");
  await press(page, "Témara");
  await rowButton(page, "Petit Taxi Temara").click();
  await press(page, "Zoom out");
  await expect(card(page, "Petit Taxi Temara")).toBeVisible();
  const [before, address] = [await places(page), page.url()];
  await page.reload();
  await expect(card(page, "Petit Taxi Temara")).toBeVisible();
  await expectPlaces(page, before);
  expect(page.url()).toBe(address);
});

test("opening and closing a station add a step back, moving the map adds none", async ({
  page,
}) => {
  await open(page, "/");
  const steps = await historyLength(page);
  for (const button of ["Salé", "Zoom in", "All", "Rabat"]) {
    const before = page.url();
    await press(page, button);
    await expect(page).not.toHaveURL(before);
  }
  expect(await historyLength(page)).toBe(steps);
  const rabat = await places(page);

  await rowButton(page, KAMRA).click();
  await expect(card(page, KAMRA)).toBeVisible();
  expect(await historyLength(page)).toBe(steps + 1);
  await press(page, "Témara");
  await expect(rows(page)).toHaveCount(4);
  const temara = await places(page);
  expect(await historyLength(page)).toBe(steps + 1);

  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expectPlaces(page, rabat);
  await page.goForward();
  await expect(card(page, KAMRA)).toBeVisible();
  await expectPlaces(page, temara);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).not.toHaveURL(/station=/);
  await page.goBack();
  await expect(card(page, KAMRA)).toBeVisible();
  await expectPlaces(page, temara);
});

test.describe("gliding", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("going back while the map still glides brings the earlier view back", async ({ page }) => {
    await open(page, "/");
    const [rabat, address] = [await places(page), page.url()];
    await rowButton(page, KAMRA).click();
    await expect(card(page, KAMRA)).toBeVisible();
    const opened = page.url();
    // All in the page: on a slow machine the glide would be over before the test could go back.
    const during = await page
      .getByRole("button", { name: "Témara", exact: true })
      .evaluate(async (button: HTMLElement) => {
        button.click();
        await new Promise((resolve) => setTimeout(resolve, 200));
        const url = location.href;
        history.back();
        return url;
      });
    // The address follows when the glide ends: it was still under way.
    expect(during).toBe(opened);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectPlaces(page, rabat);
    // Long enough for the glide to have ended, had it gone on.
    await page.waitForTimeout(2000);
    await expectPlaces(page, rabat);
    expect(page.url()).toBe(address);
  });

  test("leaving while the map still glides does not come back to the map", async ({ page }) => {
    await open(page, "/");
    // Its page waits for its code, so the map is still there when it ends its glide.
    await page.route(/\/system-[^/]*\.js$/, async (route) => {
      await page.waitForTimeout(2500);
      await route.continue();
    });
    await press(page, "Témara");
    await page.getByRole("link", { name: "System status" }).click();
    await expect(page.getByRole("heading", { name: "System status" })).toBeVisible();
    await expect(page).toHaveURL(/\/system$/);
  });
});

test("a station opened while the map still zooms leaves the way back zoomed in", async ({
  page,
}) => {
  await open(page, "/");
  const address = page.url();
  // All in the page: on a slow machine the zoom would be over before the test could press.
  const during = await pin(page, CLOSE[1]).evaluate(async (button: HTMLElement) => {
    const { x, y } = button.getBoundingClientRect();
    const zoomIn = { deltaY: -300, clientX: x, clientY: y, bubbles: true, cancelable: true };
    document.querySelector("canvas")?.dispatchEvent(new WheelEvent("wheel", zoomIn));
    await new Promise((resolve) => setTimeout(resolve, 150));
    const before = location.href;
    button.click();
    return before;
  });
  expect(during).toBe(address);
  await expect(card(page, CLOSE[1])).toBeVisible();
  await settled(page);
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(zoomOf(page.url())).toBeGreaterThan(zoomOf(address));
});

test("going back before the map's code has loaded brings the earlier view back", async ({
  page,
}) => {
  await open(page, "/");
  const [rabat, address] = [await places(page), page.url()];
  await rowButton(page, KAMRA).click();
  await expect(card(page, KAMRA)).toBeVisible();
  await press(page, "Témara");
  await expect(rows(page)).toHaveCount(4);

  const release = await holdMapCode(page);
  await page.reload();
  await expect(card(page, KAMRA)).toBeVisible();
  // Asked for over the view the rider then leaves.
  await press(page, "Salé");
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  release();
  await expect(pins(page)).toHaveCount(26);
  await expectPlaces(page, rabat);
  expect(page.url()).toBe(address);
});

test("a link to an unknown station says so above a working map and list", async ({ page }) => {
  // A link made during phase 01, to a station Korsa still has: it names the station the old way.
  await open(page, `/?lat=34.0353&lng=-6.8065&z=13&station=${KAMRA_RECORD}`);
  const message = page.getByRole("alert");
  await expect(message).toHaveText("Korsa doesn’t have the station this link points to.");
  const [messageBox, mapBox] = [await boxOf(message), await boxOf(stationMap(page))];
  expect(messageBox.y + messageBox.height).toBeLessThanOrEqual(mapBox.y);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await press(page, "Rabat");
  for (const name of EDGES.Rabat) await expect(pin(page, name)).toBeInViewport({ ratio: 1 });
  await rowButton(page, KAMRA).click();
  await expect(card(page, KAMRA)).toBeVisible();
  await expect(message).toHaveCount(0);
  await page.goBack();
  await expect(message).toBeVisible();
});

for (const { broken, address } of [
  { broken: "is missing", address: "/" },
  { broken: "misses a part", address: "/?lat=34.02&lng=-6.83" },
  { broken: "is not a number", address: "/?lat=abc&lng=-6.83&z=13" },
  { broken: "is in Tangier", address: "/?lat=35.76&lng=-5.83&z=13" },
  { broken: "is not even an address", address: "/?lat=%E0%A4%A&lng=[&z={" },
]) {
  test(`a position that ${broken} opens on Rabat, or on the station of the link`, async ({
    page,
  }) => {
    await open(page, address);
    for (const name of EDGES.Rabat) await expect(pin(page, name)).toBeInViewport({ ratio: 1 });
    await expect(pin(page, "Petit Taxi Temara")).not.toBeInViewport();

    const separator = address.includes("?") ? "&" : "?";
    await open(page, `${address}${separator}station=${await stationId(page, "node/8744658301")}`);
    const name = "موقف الطاكسيات الكبيرة - تالوين";
    await expect(card(page, name)).toBeVisible();
    // In the middle of the map, so the card at its side does not cover it.
    const [map, opened] = [await boxOf(stationMap(page)), await boxOf(pin(page, name))];
    expect(opened.x + opened.width / 2 - map.x).toBeCloseTo(map.width / 2, -1);
    expect(opened.y + opened.height / 2 - map.y).toBeCloseTo(map.height / 2, -1);
  });
}

for (const { locale, edited, heading, unknown } of [
  {
    locale: "en-GB",
    edited: "Last edited in OpenStreetMap",
    heading: "4 stations in view",
    unknown: "Korsa doesn’t have the station this link points to.",
  },
  {
    locale: "fr-MA",
    edited: "Dernière modification dans OpenStreetMap",
    heading: "4 stations visibles",
    unknown: "Korsa n’a pas la station indiquée par ce lien.",
  },
]) {
  test.describe(`opened in ${locale}`, () => {
    test.use({ locale });

    test("the same link reads in the language of whoever opens it", async ({ page }) => {
      const link = `/?lat=33.92409&lng=-6.91384&z=13.5&station=${await stationId(page, KAMRA_RECORD)}`;
      await open(page, link);
      await expect(card(page, KAMRA)).toContainText(edited);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      await expect(page).toHaveURL(link);

      await page.goto("/?station=node/1");
      await expect(page.getByRole("alert")).toHaveText(unknown);
    });
  });
}

test.describe("in a window that changes size", () => {
  test.use({ viewport: { width: 390, height: 664 } });

  test("the address stays, and the map returns to it", async ({ page }) => {
    // The whole pilot area: a wide window can't show it from this far, so the map has to zoom in.
    const id = await stationId(page, KAMRA_RECORD);
    await open(page, `/?lat=33.9851&lng=-6.8517&z=9&station=${id}`);
    const [before, address] = [await places(page), page.url()];
    expect(address).toContain("z=9&");
    for (const viewport of [
      { width: 1600, height: 1000 },
      { width: 390, height: 664 },
    ]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(async () => (await boxOf(stationMap(page))).width)
        .toBe(viewport.width < 640 ? viewport.width : viewport.width - 320);
      // The map follows its box a moment later.
      await settled(page);
      expect(page.url()).toBe(address);
      await expect(card(page, KAMRA)).toBeVisible();
    }
    await expectPlaces(page, before);
  });
});

test("Back returns to the station from the system page and from OpenStreetMap", async ({
  page,
}) => {
  await page.route("https://www.openstreetmap.org/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>The record</h1>" }),
  );
  await open(page, "/");
  await press(page, "Salé");
  await rowButton(page, "Gare Grand Taxi").click();
  await expect(card(page, "Gare Grand Taxi")).toBeVisible();
  const [before, address] = [await places(page), page.url()];

  await page.getByRole("link", { name: "System status" }).click();
  await expect(page.getByRole("heading", { name: "System status" })).toBeVisible();
  expect(new URL(page.url()).search).toBe("");
  await page.goBack();
  await expect(card(page, "Gare Grand Taxi")).toBeVisible();
  await expectPlaces(page, before);
  expect(page.url()).toBe(address);

  await card(page, "Gare Grand Taxi")
    .getByRole("link", { name: "See it in OpenStreetMap" })
    .click();
  await expect(page.getByRole("heading", { name: "The record" })).toBeVisible();
  await page.goBack();
  await expect(card(page, "Gare Grand Taxi")).toBeVisible();
  await expectPlaces(page, before);
  expect(page.url()).toBe(address);
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expectPlaces(page, before);
});

test("a link still opens its station when the browser can't draw a map", async ({ page }) => {
  await withoutWebGL(page);
  const position = "/?lat=33.9851&lng=-6.8517&z=13";
  await page.goto(`${position}&station=${await stationId(page, KAMRA_RECORD)}`);
  await expect(page.getByRole("status")).toHaveText("This browser can’t show the map.");
  await expect(card(page, KAMRA)).toBeVisible();
  await rowButton(page, "Taxis").click();
  await expect(card(page, "Taxis")).toBeVisible();
  // The position is not lost for whoever gets the link next.
  await expect(page).toHaveURL(`${position}&station=${await stationId(page, "way/1191600210")}`);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("opening, closing and going back leave the list where it was", async ({ page }) => {
    await open(page, "/");
    await page.getByRole("button", { name: "All", exact: true }).tap();
    await expect(rows(page)).toHaveCount(26);
    const list = page.getByRole("list", { name: "26 stations in view" });
    const last = rowButton(page, "Grandes Taxis de Temara");
    await last.scrollIntoViewIfNeeded();
    const scrolled = await list.evaluate((element) => element.scrollTop);
    expect(scrolled).toBeGreaterThan(100);
    const expectScroll = () =>
      expect.poll(() => list.evaluate((element) => element.scrollTop)).toBe(scrolled);

    await last.tap();
    await expect(card(page, "Grandes Taxis de Temara")).toBeVisible();
    await expectScroll();
    await page.goBack();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectScroll();
    await page.goForward();
    await expect(card(page, "Grandes Taxis de Temara")).toBeVisible();
    await expectScroll();
    await card(page, "Grandes Taxis de Temara").getByRole("button", { name: "Close" }).tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectScroll();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
});
