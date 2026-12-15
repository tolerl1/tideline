// Commands the browser tests run in Playwright, for engines without Chromium's debugging channel.
import type { BrowserCommand } from "vitest/node";

/** The media features tests switch. Unset ones go back to the browser's own. */
export interface MediaFeatures {
  "prefers-color-scheme"?: "light" | "dark";
  "prefers-reduced-motion"?: "reduce" | "no-preference";
}

const emulateMedia: BrowserCommand<[MediaFeatures]> = async ({ page }, features) => {
  await page.emulateMedia({
    colorScheme: features["prefers-color-scheme"] ?? null,
    reducedMotion: features["prefers-reduced-motion"] ?? null,
  });
};

/** Moves the mouse to a point in the test's own frame, by way of the page's corner. */
const moveMouse: BrowserCommand<[x: number, y: number]> = async ({ page, iframe }, x, y) => {
  const root = iframe.locator("html");
  const frame = await iframe.owner().boundingBox();
  if (frame === null) {
    throw new Error("the test's frame isn't visible");
  }
  // Vitest may draw the frame smaller than its viewport, to fit the window.
  const scale = frame.width / (await root.evaluate(() => window.innerWidth));
  // A move that ends where the mouse already was doesn't update :hover.
  await page.mouse.move(0, 0);
  await page.mouse.move(frame.x + x * scale, frame.y + y * scale);
};

const pressMouse: BrowserCommand = async ({ page }) => page.mouse.down();

/** Lets go away from the element, so it isn't clicked. */
const releaseMouse: BrowserCommand = async ({ page }) => {
  await page.mouse.move(0, 0);
  await page.mouse.up();
};

/** For `browser.commands` in the Vitest config. */
export const browserCommands = { emulateMedia, moveMouse, pressMouse, releaseMouse };

declare module "vitest/browser" {
  interface BrowserCommands {
    emulateMedia: (features: MediaFeatures) => Promise<void>;
    moveMouse: (x: number, y: number) => Promise<void>;
    pressMouse: () => Promise<void>;
    releaseMouse: () => Promise<void>;
  }
}
