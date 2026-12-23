/**
 * The `test` every journey uses instead of Playwright's: it blocks each request that leaves the
 * app, so an outage of the map background (its only outside service) cannot fail the suite, and
 * the suite never loads that service. It blocks them in the test's own `context` and its pages: use
 * those, with `test.use()` for another language or motion, never `browser.newContext()`.
 */
import { test as base } from "@playwright/test";
import { WEB_URL } from "./env.ts";

export const test = base.extend<{ blockOutsideServices: void }>({
  blockOutsideServices: [
    async ({ context }, use) => {
      const appOrigin = new URL(WEB_URL).origin;
      await context.route(
        (url) => url.origin !== appOrigin,
        (route) => route.abort(),
      );
      await use();
    },
    { auto: true },
  ],
});
export { expect } from "@playwright/test";
