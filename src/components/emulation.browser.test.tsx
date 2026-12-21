// test/browser-setup.ts sets the device back before every test: touch, media features and safe areas
// belong to the browser page, which test files share, so one test's device must never reach the next.
import { describe, expect, it } from "vitest";
import {
  hasTouch,
  isChromium,
  isIphone,
  setMedia,
  setSafeArea,
  setTouch,
} from "../../test/emulate.js";

/** What the page says about its device. */
function device(): { coarse: boolean; reduced: boolean; dark: boolean; foot: string } {
  const probe = document.createElement("div");
  probe.style.paddingBottom = "env(safe-area-inset-bottom, 0px)";
  document.body.append(probe);
  const foot = getComputedStyle(probe).paddingBottom;
  probe.remove();
  return {
    coarse: matchMedia("(pointer: coarse)").matches,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
    dark: matchMedia("(prefers-color-scheme: dark)").matches,
    foot,
  };
}

// These run in order: the first reads the device, the second changes everything and leaves it so.
describe("the emulated device", () => {
  let start: ReturnType<typeof device> | undefined;

  it("starts as the browser's own", () => {
    start = device();
    expect(start).toMatchObject({ coarse: isIphone, reduced: false, foot: "0px" });
  });

  it("can be changed", async () => {
    if (hasTouch) {
      await setTouch(true);
    }
    await setMedia({ "prefers-reduced-motion": "reduce", "prefers-color-scheme": "dark" });
    await setSafeArea({ bottom: 34 });
    expect(device()).toEqual({
      // Desktop WebKit can't become a touch screen, and only Chromium emulates safe areas.
      coarse: hasTouch,
      reduced: true,
      dark: true,
      foot: isChromium ? "34px" : start?.foot,
    });
  });

  it("is the browser's own again for the next test", () => {
    expect(device()).toEqual(start);
  });
});
