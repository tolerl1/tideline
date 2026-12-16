// test/browser-setup.ts moves the mouse to the corner before every test, so a hover left by one test
// can't reach the next.
import { commands } from "vitest/browser";
import { render } from "vitest-browser-react";
import { describe, expect, it } from "vitest";
import { isIphone } from "../../test/emulate.js";

/** A box that fills the page, apart from the corner where the mouse rests. */
function Box(): React.ReactNode {
  return <div data-testid="box" style={{ margin: 50, blockSize: 300 }} />;
}

// An iPhone has no mouse. These two run in order: the first leaves the mouse where the second looks.
describe.skipIf(isIphone)("the mouse", () => {
  it("can be left on an element", async () => {
    const screen = await render(<Box />);
    await commands.moveMouse(150, 150);
    await expect.poll(() => screen.getByTestId("box").element().matches(":hover")).toBe(true);
  });

  it("is back in the corner for the next test", async () => {
    const screen = await render(<Box />);
    // The browser works out what's under a resting mouse when it next draws the page.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(screen.getByTestId("box").element().matches(":hover")).toBe(false);
  });
});
