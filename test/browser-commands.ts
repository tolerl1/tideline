// Commands the browser tests run in Playwright, for engines without Chromium's debugging channel.
import type { BrowserCommand, BrowserCommandContext } from "vitest/node";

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

/** Turns a point in the test's own frame into one on the whole page. */
async function pagePoint(
  { iframe }: BrowserCommandContext,
  x: number,
  y: number,
): Promise<[x: number, y: number]> {
  const frame = await iframe.owner().boundingBox();
  if (frame === null) {
    throw new Error("the test's frame isn't visible");
  }
  // Vitest may draw the frame smaller than its viewport, to fit the window.
  const scale = frame.width / (await iframe.locator("html").evaluate(() => window.innerWidth));
  return [frame.x + x * scale, frame.y + y * scale];
}

/** Moves the mouse to a point in the test's own frame, by way of the page's corner. */
const moveMouse: BrowserCommand<[x: number, y: number]> = async (context, x, y) => {
  const point = await pagePoint(context, x, y);
  // A move that ends where the mouse already was doesn't update :hover.
  await context.page.mouse.move(0, 0);
  await context.page.mouse.move(...point);
};

/**
 * Moves the mouse in small steps from where it is, so it crosses everything on the way. In one step, as
 * a quick hand does, it skips what's between.
 */
const glideMouse: BrowserCommand<[x: number, y: number, steps?: number]> = async (
  context,
  x,
  y,
  steps = 12,
) => {
  await context.page.mouse.move(...(await pagePoint(context, x, y)), { steps });
};

/** Touches a point with a finger. Chromium can hold it there; an iPhone only taps. */
const touch: BrowserCommand<[x: number, y: number, hold: number]> = async (context, x, y, hold) => {
  const { page } = context;
  const [pageX, pageY] = await pagePoint(context, x, y);
  if (page.context().browser()?.browserType().name() !== "chromium") {
    await page.touchscreen.tap(pageX, pageY);
    return;
  }
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: pageX, y: pageY }],
  });
  await page.waitForTimeout(hold);
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach();
};

const pressMouse: BrowserCommand = async ({ page }) => page.mouse.down();

/** Lets go away from the element, so it isn't clicked. */
const releaseMouse: BrowserCommand = async ({ page }) => {
  await page.mouse.move(0, 0);
  await page.mouse.up();
};

/** Lets go where the mouse is, as at the end of a drag. */
const liftMouse: BrowserCommand = async ({ page }) => page.mouse.up();

/** For `browser.commands` in the Vitest config. */
export const browserCommands = {
  emulateMedia,
  moveMouse,
  glideMouse,
  touch,
  pressMouse,
  releaseMouse,
  liftMouse,
};

declare module "vitest/browser" {
  interface BrowserCommands {
    emulateMedia: (features: MediaFeatures) => Promise<void>;
    moveMouse: (x: number, y: number) => Promise<void>;
    glideMouse: (x: number, y: number, steps?: number) => Promise<void>;
    touch: (x: number, y: number, hold: number) => Promise<void>;
    pressMouse: () => Promise<void>;
    releaseMouse: () => Promise<void>;
    liftMouse: () => Promise<void>;
  }
}
