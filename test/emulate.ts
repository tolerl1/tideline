// Emulates a device's settings in whichever engine the tests run. What an engine can't do is named
// here, so a test that needs it can say so with `it.skipIf(...)`. The catalog checks slow the
// CPU through Chromium's DevTools, which WebKit doesn't have (test/catalog/docs-pages.check.ts).
import { cdp, commands, page, server } from "vitest/browser";
import type { MediaFeatures } from "./browser-commands.js";

/** Chromium has a debugging channel (CDP) that sets states and settings directly. */
export const isChromium = server.browser === "chromium";

/** The iPhone run: always a touch screen, so sizes that apply only with a mouse never show. */
export const isIphone = !isChromium && window.matchMedia("(pointer: coarse)").matches;

/** Desktop WebKit can't become a touch screen; the iPhone run covers touch there. */
export const hasTouch = isChromium || isIphone;

/**
 * Whether a test can hold a finger down, as for a long press. Playwright can tap an iPhone's screen
 * but not hold a finger on it, and desktop WebKit has no touch screen.
 */
export const holdsTouch = isChromium;

/**
 * Turns touch-screen emulation on or off.
 *
 * @param on - Whether the screen is a touch screen.
 */
export async function setTouch(on: boolean): Promise<void> {
  if (isChromium) {
    await cdp().send("Emulation.setTouchEmulationEnabled", {
      enabled: on,
      ...(on ? { maxTouchPoints: 1 } : {}),
    });
  } else if (on && !isIphone) {
    throw new Error("desktop WebKit can't emulate touch: guard the test with hasTouch");
  }
}

/**
 * The screens where tap targets are at least 44px, for `it.each`. Desktop WebKit has no touch
 * screen, so it gets the narrow one only.
 *
 * @param width - The phone's width in px.
 * @param height - The phone's height in px.
 * @returns Each screen's name, and what sets it up.
 */
export function tapScreens(
  width: number,
  height: number,
): Array<[name: string, setUp: () => Promise<void>]> {
  const phone: [string, () => Promise<void>] = [
    "at phone width",
    async () => page.viewport(width, height),
  ];
  return hasTouch ? [phone, ["on a touch screen", async () => setTouch(true)]] : [phone];
}

/**
 * Sets the device's media features, such as reduced motion.
 *
 * @param features - The features to set; the others go back to the browser's own.
 */
export async function setMedia(features: MediaFeatures): Promise<void> {
  if (isChromium) {
    await cdp().send("Emulation.setEmulatedMedia", {
      features: Object.entries(features).map(([name, value]) => ({ name, value })),
    });
  } else {
    await commands.emulateMedia(features);
  }
}

/**
 * Sets the device's safe areas, such as the space around a phone's home indicator. Chromium only.
 *
 * @param insets - The insets in px; none to clear them.
 */
export async function setSafeArea(insets: Record<string, number>): Promise<void> {
  if (isChromium) {
    await cdp().send("Emulation.setSafeAreaInsetsOverride", { insets });
  }
}
