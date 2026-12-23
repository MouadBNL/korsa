/**
 * The map's background coming and going, as on a poor connection. A stand-in answers for the
 * service (src/background.ts): the real one is looked at by eye.
 */
import type { Page } from "@playwright/test";
import { serveBackground } from "../src/background.ts";
import { card, EDGES, pin, pins, press, rowButton, rows } from "../src/station-map.ts";
import { expect, test } from "../src/test.ts";

const MISSING = "The map background can’t load.";

const expectMissing = (page: Page) => expect(page.getByRole("status")).toHaveText(MISSING);
const expectNoMessage = (page: Page) => expect(page.getByRole("status")).toBeEmpty();

/** Opens the map with its background there. No message is not enough: it may still be loading. */
async function openWithBackground(page: Page, address = "/") {
  await page.goto(address);
  await expect(pins(page)).toHaveCount(26);
  await page.waitForLoadState("networkidle");
  await expectNoMessage(page);
}

test.describe("without gliding", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a background that could not load comes back when the map moves", async ({ page }) => {
    const background = await serveBackground(page, false);
    await page.goto("/");
    await expect(pins(page)).toHaveCount(26);
    await expectMissing(page);

    background.answer(true);
    await press(page, "Salé");
    await expectNoMessage(page);
  });

  test("a background that could not load comes back with the connection", async ({
    page,
    context,
  }) => {
    const background = await serveBackground(page, false);
    await page.goto("/");
    await expectMissing(page);
    await context.setOffline(true);
    background.answer(true);
    await context.setOffline(false);
    await expect(page.getByRole("status")).toBeEmpty();
  });

  test("moving a lot does not ask the service again each time", async ({ page }) => {
    const background = await serveBackground(page, false);
    await page.goto("/");
    await expect(pins(page)).toHaveCount(26);
    await expectMissing(page);
    const before = background.styleRequests();
    for (const area of ["Salé", "Rabat", "Témara", "All", "Salé", "Rabat"]) {
      await press(page, area);
      await expectMissing(page);
    }
    expect(background.styleRequests() - before).toBe(1);
  });

  test("a connection lost later is told where nothing loads, and comes back", async ({
    page,
    context,
  }) => {
    const background = await serveBackground(page, true);
    await openWithBackground(page);

    background.answer(false);
    await press(page, "Témara");
    await expectMissing(page);
    await expect(rows(page)).toHaveCount(4);
    // Rabat had loaded.
    await press(page, "Rabat");
    await expectNoMessage(page);

    await press(page, "Témara");
    await expectMissing(page);
    await context.setOffline(true);
    background.answer(true);
    await context.setOffline(false);
    await expectNoMessage(page);
  });
});

test("losing the browser's drawing is told, and the areas and stations keep working", async ({
  page,
}) => {
  await serveBackground(page, true);
  await openWithBackground(page);

  const drawing = await page.evaluateHandle(() => {
    const context = document.querySelector("canvas")?.getContext("webgl2");
    return context?.getExtension("WEBGL_lose_context");
  });
  await drawing.evaluate((each) => each?.loseContext());
  await expectMissing(page);
  await press(page, "Témara");
  await expect(rows(page)).toHaveCount(4);
  for (const name of EDGES["Témara"]) await expect(pin(page, name)).toBeInViewport({ ratio: 1 });
  await rowButton(page, "Petit Taxi Temara").click();
  await expect(card(page, "Petit Taxi Temara")).toBeVisible();

  await drawing.evaluate((each) => each?.restoreContext());
  await expectNoMessage(page);
  await expect(rows(page)).toHaveCount(4);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });

  test("the message is over the credits of a background that has gone", async ({ page }) => {
    const background = await serveBackground(page, true);
    // Close enough that nothing loaded here can stand in for Témara.
    await openWithBackground(page, "/?lat=34.0353&lng=-6.8065&z=15");
    const credits = page.getByText("The sea, for tests");
    await expect(credits).toBeVisible();

    background.answer(false);
    await press(page, "Témara");
    await expectMissing(page);
    // A click reaches it only when nothing is over it.
    await page
      .getByRole("status")
      .click({ trial: true, position: { x: 195, y: 10 }, timeout: 2000 });
    await page
      .getByRole("status")
      .click({ trial: true, position: { x: 370, y: 10 }, timeout: 2000 });
  });
});
