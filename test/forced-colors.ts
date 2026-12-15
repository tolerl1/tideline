// Browser helpers for high-contrast mode (`forced-colors: active`), where the system replaces
// the page's colors with its own. Chromium only: Safari has no such mode, and Playwright's WebKit
// matches the media query without replacing any colors.
import { cdp } from "vitest/browser";
import { paint } from "./states.js";

/** Turns high-contrast mode on or off, as the browser's own rendering emulation does. */
export async function setForcedColors(on: boolean): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: on ? [{ name: "forced-colors", value: "active" }] : [],
  });
}

/**
 * A CSS system color, such as `Highlight`, as painted now.
 *
 * @param name - The system color's name.
 * @returns The color as `r,g,b`.
 */
export function systemColor(name: string): string {
  const probe = document.createElement("span");
  probe.style.setProperty("forced-color-adjust", "none");
  probe.style.color = name;
  document.body.append(probe);
  const color = paint(getComputedStyle(probe).color).join();
  probe.remove();
  return color;
}

/**
 * An element's painted fill and text color.
 *
 * @param element - The element.
 * @param pseudo - A pseudo-element to read instead, such as `::before`.
 * @returns Both colors as `r,g,b`.
 */
export function colorsOf(element: Element, pseudo?: string): { fill: string; text: string } {
  const style = getComputedStyle(element, pseudo);
  return { fill: paint(style.backgroundColor).join(), text: paint(style.color).join() };
}
