/**
 * Reading what the source says about a station, with the background service blocked as in every
 * journey (src/test.ts). Station names come from research/grands-taxis/rabat-sale-temara.geojson.
 */
import type { Locator, Page } from "@playwright/test";
import { boxOf, pin, pins, rows, zoomUntilApart } from "../src/station-map.ts";
import { expect, test } from "../src/test.ts";

// Movements jump instead of gliding, so an assertion never reads the map half way.
test.use({ contextOptions: { reducedMotion: "reduce" } });

/** Two stations on the same avenue, about 60 m apart. */
const UNNAMED = "Unnamed station near Avenue Ibn Rochd";
const NAMED = "station des grands taxis";

const card = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });
const rowButton = (page: Page, name: string) =>
  rows(page)
    .filter({ has: page.getByText(name, { exact: true }) })
    .getByRole("button");

/** Presses Tab until `target` has the focus, as someone without a mouse gets there. */
async function tabTo(page: Page, target: Locator) {
  await expect(async () => {
    await page.keyboard.press("Tab");
    await expect(target).toBeFocused({ timeout: 1 });
  }).toPass({ intervals: [1], timeout: 10_000 });
}

/** What the open card says, by the label of each field. */
async function facts(page: Page): Promise<Record<string, string>> {
  const dialog = page.getByRole("dialog");
  const [labels, values] = [
    await dialog.getByRole("term").allTextContents(),
    await dialog.getByRole("definition").allTextContents(),
  ];
  return Object.fromEntries(labels.map((label, index) => [label, values[index] ?? ""]));
}

async function expectNoSidewaysScroll(element: Locator) {
  const hidden = await element.evaluate((each) => each.scrollWidth - each.clientWidth);
  expect(hidden).toBe(0);
}

test("two close stations open separately from their pins, without moving the map", async ({
  page,
}) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  await zoomUntilApart(page, pin(page, UNNAMED), pin(page, NAMED));
  const before = await boxOf(pin(page, NAMED));

  await pin(page, UNNAMED).click();
  await expect(card(page, UNNAMED)).toContainText("Avenue Ibn Rochd");
  await expect(card(page, UNNAMED)).toContainText("Unknown");

  await pin(page, NAMED).click();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(card(page, NAMED)).toContainText("Avenue Ibn Rochd");
  await expect(card(page, NAMED)).toContainText("Grand taxi, guessed from the name");

  const after = await boxOf(pin(page, NAMED));
  expect(after.x + after.width / 2).toBeCloseTo(before.x + before.width / 2, 0);
  expect(after.y + after.height / 2).toBeCloseTo(before.y + before.height / 2, 0);
});

test("the keyboard alone opens both from the list, and Escape goes back to the row", async ({
  page,
}) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  await page.getByRole("button", { name: "All", exact: true }).focus();
  for (const name of [UNNAMED, NAMED]) {
    const row = rowButton(page, name);
    await tabTo(page, row);
    await page.keyboard.press("Enter");
    await expect(card(page, name)).toBeFocused();
    await expect(row).toHaveAttribute("aria-current", "true");
    await expect(pin(page, name)).toHaveAttribute("aria-current", "true");

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(row).toBeFocused();
    await expect(page.locator("[aria-current=true]")).toHaveCount(0);
  }
});

test("closing goes back to the pin, whether a mouse or the keyboard opened it", async ({
  page,
}) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  const opened = pin(page, "Taxis Kamra");
  await opened.click();
  await expect(card(page, "Taxis Kamra")).toBeFocused();
  await card(page, "Taxis Kamra").getByRole("button", { name: "Close" }).click();
  await expect(opened).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(card(page, "Taxis Kamra")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(opened).toBeFocused();
});

test("the card stays open while the map moves, even when its station leaves the view", async ({
  page,
}) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  await rowButton(page, "Taxis Kamra").click();
  const opened = card(page, "Taxis Kamra");
  await expect(opened).toBeFocused();

  await page.getByRole("region", { name: "Map", exact: true }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(opened).toBeVisible();
  for (const area of ["Témara", "Salé", "All", "Témara"]) {
    await page.getByRole("button", { name: area, exact: true }).click();
    await expect(opened).toBeVisible();
  }
  await expect(rows(page)).toHaveCount(4);

  // The row it was opened from is gone, so the focus goes to the list instead.
  await opened.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("heading", { name: "4 stations in view" })).toBeFocused();
});

test("the selected pin is over the other pins, and under the card", async ({ page }) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  await rowButton(page, UNNAMED).click();
  // The other station's pin comes later and overlaps this one, but the selected one takes the click.
  await expect(pin(page, UNNAMED)).toHaveAttribute("aria-current", "true");
  await pin(page, UNNAMED).click();
  await expect(card(page, UNNAMED)).toBeVisible();

  await page.getByRole("button", { name: "Témara", exact: true }).click();
  await rowButton(page, "Station Grands Taxis Massira 1").click();
  const opened = card(page, "Station Grands Taxis Massira 1");
  const { x, y, width, height } = await boxOf(pin(page, "Station Grands Taxis Massira 1"));
  const covered = opened.locator("dl");
  const { x: left, y: top } = await boxOf(covered);
  expect(x).toBeGreaterThan(left);
  await covered.click({
    position: { x: x + width / 2 - left, y: y + height / 2 - top },
    timeout: 2000,
  });
});

test("Escape while using the map closes the card and leaves the focus on the map", async ({
  page,
}) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  await rowButton(page, "Taxis Kamra").click();
  await expect(card(page, "Taxis Kamra")).toBeFocused();
  const map = page.getByRole("region", { name: "Map", exact: true });
  await map.focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(map).toBeFocused();
});

test("an Arabic name keeps its direction, next to its French label", async ({ page }) => {
  const name = "موقف الطاكسيات الكبيرة - تالوين";
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  await page.getByRole("button", { name: "Salé", exact: true }).click();
  await rowButton(page, name).click();
  await expect(card(page, name).getByRole("heading").getByText(name)).toHaveCSS("direction", "rtl");
  expect(await facts(page)).toEqual({
    "Taxi type": "Grand taxi, guessed from the name",
    "Name in French": "Grands Taxis",
    City: "Salé",
    "Nearby street": "Avenue Hassan II",
    Coordinates: "34.03508, -6.80653",
    Position: "A point placed on the map",
    "Last edited in OpenStreetMap": "May 22, 2021",
  });
  await expect(card(page, name).getByRole("link")).toHaveAttribute(
    "href",
    "https://www.openstreetmap.org/node/8744658301",
  );
});

test("a field the source doesn't have is left out", async ({ page }) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  await page.getByRole("button", { name: "Salé", exact: true }).click();
  await rowButton(page, "Grand Taxi").click();
  await expect(card(page, "Grand Taxi")).toBeVisible();
  expect(Object.keys(await facts(page))).toEqual([
    "Taxi type",
    "City",
    "Coordinates",
    "Position",
    "Last edited in OpenStreetMap",
  ]);
});

test("every card says its station is unverified, and never that its type is known", async ({
  page,
}) => {
  await page.goto("/");
  await expect(pins(page)).toHaveCount(26);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(rows(page)).toHaveCount(26);
  const types: Record<string, number> = {};
  for (const row of await rows(page).getByRole("button").all()) {
    await row.click();
    await expect(row).toHaveAttribute("aria-current", "true");
    await expect(page.getByRole("dialog")).toContainText(
      "Unverified: no rider has confirmed this station yet.",
    );
    const { "Taxi type": type = "" } = await facts(page);
    types[type] = (types[type] ?? 0) + 1;
  }
  expect(types).toEqual({
    "Grand taxi, guessed from the name": 7,
    "Petit taxi, guessed from the name": 3,
    Unknown: 16,
  });
});

test("stations open from the list without a background, and without a map", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("The map background can’t load.");
  await rowButton(page, NAMED).click();
  await expect(card(page, NAMED)).toBeVisible();

  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.reload();
  await expect(page.getByRole("status")).toHaveText("This browser can’t show the map.");
  await rowButton(page, NAMED).click();
  await expect(card(page, NAMED)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(rowButton(page, NAMED)).toBeFocused();
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 390, height: 664 },
]) {
  test.describe(`on a phone, ${String(viewport.width)} x ${String(viewport.height)}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true, locale: "fr-MA" });

    test("the drawer opens over the list, scrolls and closes, in French", async ({ page }) => {
      await page.goto("/");
      const map = page.getByRole("region", { name: "Carte des stations" });
      await expect(map.getByRole("button")).toHaveCount(26);
      const row = page.getByRole("listitem").getByRole("button", { name: NAMED });
      await row.tap();

      const drawer = page.getByRole("dialog", { name: NAMED, exact: true });
      await expect(drawer).toContainText(
        "Non vérifiée : aucun voyageur n’a encore confirmé cette station.",
      );
      await expect(drawer).toContainText("Grand taxi, deviné d’après le nom");
      await expect(drawer).toContainText("29 avril 2024");
      // It leaves the whole map in sight and in use.
      const mapBox = await boxOf(map);
      await expect
        .poll(async () => (await boxOf(drawer)).y)
        .toBeGreaterThanOrEqual(mapBox.y + mapBox.height - 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
      await expectNoSidewaysScroll(drawer);

      const link = drawer.getByRole("link", { name: "Voir dans OpenStreetMap" });
      await drawer.evaluate((element) => element.scrollTo(0, element.scrollHeight));
      await expect(link).toBeInViewport({ ratio: 1 });
      // Its name and its button stay in reach.
      await expect(drawer.getByRole("heading", { name: NAMED })).toBeInViewport({ ratio: 1 });
      await map.getByRole("button", { name: "Taxis", exact: true }).tap();
      const next = page.getByRole("dialog", { name: "Taxis", exact: true });
      await next.getByRole("button", { name: "Fermer" }).tap();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(row).toBeInViewport();
    });
  });
}
