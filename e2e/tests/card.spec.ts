/**
 * Reading what the source says about a station, with the background service blocked as in every
 * journey (src/test.ts). Station names come from research/grands-taxis/rabat-sale-temara.geojson.
 */
import type { Page } from "@playwright/test";
import { boxOf, pin, pins, zoomUntilApart } from "../src/station-map.ts";
import { expect, test } from "../src/test.ts";

// Movements jump instead of gliding, so an assertion never reads the map half way.
test.use({ contextOptions: { reducedMotion: "reduce" } });

/** Two stations on the same avenue, about 60 m apart. */
const UNNAMED = "Unnamed station near Avenue Ibn Rochd";
const NAMED = "station des grands taxis";

const card = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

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
