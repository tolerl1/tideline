// Tooltip in a real browser: hover, focus, Escape, touch, screen readers, placement and look.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { cdp, commands, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveToken } from "../../../test/color.js";
import { hasTouch, isChromium, isIphone, setMedia, setTouch } from "../../../test/emulate.js";
import { focusInside } from "../../../test/find.js";
import { paint, sequentially, textContrast } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button } from "../button/Button.js";
import { Input } from "../field/Input.js";
import { Menu } from "../menu/Menu.js";
import { Sheet } from "../sheet/Sheet.js";
import { Tooltip, type TooltipPlacement } from "./Tooltip.js";

const root = document.documentElement;
const LONG = "Adds a stop to the end of this trip, after the last one you planned";

// Read final state colors, not values partway through a transition or animation.
const noMotion = document.createElement("style");
noMotion.textContent =
  "*, *::before, *::after { transition: none !important; animation: none !important; }";
document.head.append(noMotion);

/** Finds an element or fails the test. */
function query(selector: string, within: ParentNode = document): HTMLElement {
  const element = within.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`no ${selector}`);
  }
  return element;
}

const tip = (): HTMLElement => query('[role="tooltip"]');
const anyOpen = (): boolean => document.querySelector(":popover-open") !== null;
const isOpen = (): boolean => tip().matches(":popover-open");
const wait = async (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** The middle of an element. */
function middle(element: Element): [x: number, y: number] {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left + width / 2, top + height / 2];
}

/** Rests the real mouse on an element. */
async function hover(element: Element): Promise<void> {
  await commands.moveMouse(...middle(element));
}

/** Rests the mouse on an element until its tooltip shows. */
async function hoverOpen(element: Element): Promise<void> {
  await hover(element);
  await expect.poll(isOpen).toBe(true);
}

/** An icon-only button with a tooltip, and a field after it. */
function More({ text = "More options", onClick }: { text?: string; onClick?: () => void }) {
  return (
    <div style={{ padding: 100, display: "flex", gap: 200 }}>
      <Tooltip text={text}>
        <Button iconOnly aria-label="More options" {...(onClick ? { onClick } : {})}>
          <svg viewBox="0 0 16 16" />
        </Button>
      </Tooltip>
      <input aria-label="Search" />
    </div>
  );
}

beforeEach(async () => {
  await page.viewport(1280, 800);
  // `glideMouse` starts from where Playwright last moved the mouse, which the shared reset can't set.
  await commands.moveMouse(0, 0);
  // Otherwise the file's first key press can go to the page around the test's frame.
  window.focus();
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await setTouch(false);
});

// An iPhone has no mouse.
describe.skipIf(isIphone)("with a mouse", () => {
  it("shows after resting for 500ms, and hides when the pointer leaves", async () => {
    await render(<More />);
    let entered = 0;
    let shown = 0;
    query("button").addEventListener("pointerenter", () => (entered = performance.now()));
    tip().addEventListener("beforetoggle", () => (shown ||= performance.now()));
    await hoverOpen(query("button"));
    // Timed by the page itself, so a slow machine can't miss the moment before it shows.
    expect(shown - entered).toBeGreaterThanOrEqual(490);
    await commands.glideMouse(600, 600);
    await expect.poll(isOpen).toBe(false);
  });

  it("shows nothing when the pointer leaves sooner", async () => {
    await render(<More />);
    // The page's clock stands still, so a slow machine can't take longer than the 500ms.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      await hover(query("button"));
      vi.advanceTimersByTime(490);
      expect(isOpen()).toBe(false);
      await commands.glideMouse(600, 600);
      vi.advanceTimersByTime(1000);
      expect(isOpen()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stays while the pointer crosses the gap onto it, stopping there, and rests on it", async () => {
    await render(<More />);
    const button = query("button");
    await hoverOpen(button);
    const [x, top] = [middle(button)[0], button.getBoundingClientRect().top];
    await commands.glideMouse(x, top - 2);
    await wait(700);
    expect(isOpen()).toBe(true);
    await commands.glideMouse(...middle(tip()));
    await wait(700);
    expect(isOpen()).toBe(true);
    expect(document.elementFromPoint(...middle(tip()))).toBe(tip());
    await commands.glideMouse(600, 600);
    await expect.poll(isOpen).toBe(false);
  });

  it("hides on Escape without moving focus, until the next hover", async () => {
    await render(<More />);
    const search = query("input");
    search.focus();
    await hoverOpen(query("button"));
    await userEvent.keyboard("{Escape}");
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(search);
    await wait(600);
    expect(isOpen()).toBe(false);
    await hoverOpen(query("button"));
  });

  it("hides when pressed, and never shows if it was still waiting", async () => {
    const onClick = vi.fn<() => void>();
    await render(<More onClick={onClick} />);
    const button = query("button");
    await hoverOpen(button);
    await userEvent.click(button);
    expect(isOpen()).toBe(false);
    await hover(button);
    await userEvent.click(button);
    await wait(600);
    expect(isOpen()).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("doesn't show for focus from a click, in a text field too", async () => {
    await render(
      <div style={{ padding: 100 }}>
        <Tooltip text="Names and notes">
          <Input aria-label="Search" />
        </Tooltip>
      </div>,
    );
    await userEvent.click(query("input"));
    expect(document.activeElement).toBe(query("input"));
    await commands.glideMouse(600, 600);
    await wait(100);
    expect(isOpen()).toBe(false);
  });

  it("with keyboard focus too, stays until both are gone", async () => {
    await render(<More />);
    await userEvent.tab();
    expect(isOpen()).toBe(true);
    await hover(query("button"));
    await commands.glideMouse(600, 600);
    await wait(100);
    expect(isOpen()).toBe(true);
    await hover(query("button"));
    await userEvent.tab();
    await wait(100);
    expect(isOpen()).toBe(true);
    await commands.glideMouse(600, 600);
    await expect.poll(isOpen).toBe(false);
  });

  it("doesn't show on a disabled button", async () => {
    await render(
      <div style={{ padding: 100 }}>
        <Tooltip text="More options">
          <Button disabled>More</Button>
        </Tooltip>
      </div>,
    );
    await hover(query("button"));
    await wait(600);
    expect(isOpen()).toBe(false);
  });

  it("removed while waiting, does nothing more", async () => {
    const failed = vi.fn<() => void>();
    window.addEventListener("error", failed);
    const screen = await render(<More />);
    await hover(query("button"));
    await screen.unmount();
    await wait(600);
    window.removeEventListener("error", failed);
    expect(document.querySelector('[role="tooltip"]')).toBe(null);
    expect(failed).not.toHaveBeenCalled();
  });
});

describe("with a keyboard", () => {
  it("shows at once on focus, and hides when focus moves", async () => {
    await render(<More />);
    await userEvent.tab();
    expect(document.activeElement).toBe(query("button"));
    expect(isOpen()).toBe(true);
    await userEvent.tab();
    expect(isOpen()).toBe(false);
  });

  it("shows when a closing popover gives focus back to its element, without an error", async () => {
    // A popover hands focus back while it's still closing, when the browser refuses to open
    // another one: the tooltip must wait for it to finish rather than throw.
    await render(
      <>
        <More />
        <div popover="auto" data-testid="panel">
          <input aria-label="Inside" />
        </div>
      </>,
    );
    const button = query("button");
    const panel = query('[data-testid="panel"]');
    await userEvent.tab();
    expect(isOpen()).toBe(true);
    // Opened from the focused button, so closing it gives focus back there.
    panel.showPopover();
    query('input[aria-label="Inside"]').focus();
    expect(isOpen()).toBe(false);
    const errors: string[] = [];
    const onError = (event: ErrorEvent): void => {
      errors.push(event.message);
      event.preventDefault();
    };
    window.addEventListener("error", onError);
    try {
      panel.hidePopover();
      expect(document.activeElement).toBe(button);
      await wait(50);
      expect(errors).toEqual([]);
      await expect.poll(isOpen).toBe(true);
    } finally {
      window.removeEventListener("error", onError);
    }
  });

  it("hides on Escape and keeps focus, until focus comes back", async () => {
    await render(<More />);
    await userEvent.tab();
    await userEvent.keyboard("{Escape}");
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(query("button"));
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    expect(isOpen()).toBe(true);
  });

  it("hides when the button is pressed with Enter or Space", async () => {
    const onClick = vi.fn<() => void>();
    await render(<More onClick={onClick} />);
    await sequentially(["{Enter}", " "], async (key) => {
      query("input").focus();
      await userEvent.tab({ shift: true });
      expect(isOpen()).toBe(true);
      await userEvent.keyboard(key);
      expect(isOpen()).toBe(false);
    });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("in a sheet, sits above it, and Escape closes only the tooltip first", async () => {
    const onClose = vi.fn<() => void>();
    await render(
      <Sheet open title="Trip" onClose={onClose}>
        <Tooltip text={LONG}>
          <Button>Add stop</Button>
        </Tooltip>
      </Sheet>,
    );
    const button = [...document.querySelectorAll("button")].find(
      ({ textContent }) => textContent === "Add stop",
    );
    button?.blur();
    await userEvent.keyboard("{F2}");
    button?.focus({ focusVisible: true });
    await expect.poll(isOpen).toBe(true);
    expect(document.elementFromPoint(...middle(tip()))).toBe(tip());
    await userEvent.keyboard("{Escape}");
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(button);
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => onClose.mock.calls.length).toBe(1);
  });
});

// Desktop WebKit has no touch screen; the iPhone run covers it.
describe.skipIf(!hasTouch)("on a touch screen", () => {
  it("never shows on a tap, which still does its job, in a text field too", async () => {
    await setTouch(true);
    const onClick = vi.fn<() => void>();
    await render(
      <div style={{ display: "grid", gap: 100, padding: 100, maxInlineSize: 150 }}>
        <Tooltip text="More options">
          <Button onClick={onClick}>More</Button>
        </Tooltip>
        <Tooltip text="Names and notes">
          <Input aria-label="Search" />
        </Tooltip>
      </div>,
    );
    await commands.touch(...middle(query("button")), 0);
    await expect.poll(() => onClick.mock.calls.length).toBe(1);
    await wait(600);
    expect(anyOpen()).toBe(false);
    await commands.touch(...middle(query("input")), 0);
    await expect.poll(() => document.activeElement).toBe(query("input"));
    await wait(600);
    expect(anyOpen()).toBe(false);
  });

  // Playwright can tap an iPhone's screen but not hold a finger on it.
  it.skipIf(!isChromium)("never shows on a long press", async () => {
    await setTouch(true);
    const shown = vi.fn<() => void>();
    await render(<More />);
    tip().addEventListener("beforetoggle", shown);
    await commands.touch(...middle(query("button")), 900);
    await wait(100);
    expect(shown).not.toHaveBeenCalled();
  });
});

describe("for screen readers", () => {
  it("isn't repeated when it's the button's own label", async () => {
    const screen = await render(<More text=" More options " />);
    const button = screen.getByRole("button", { name: "More options" });
    await expect.element(button).not.toHaveAttribute("aria-describedby");
    await expect.element(tip()).toHaveAttribute("aria-hidden", "true");
  });

  it("describes the element, after its own descriptions, even while closed", async () => {
    const screen = await render(
      <>
        <p id="own">Saved.</p>
        <Tooltip text="Adds a stop.">
          <Button aria-describedby="own">Add</Button>
        </Tooltip>
        <Tooltip text="Copies the trip.">
          <Button>Copy</Button>
        </Tooltip>
      </>,
    );
    const button = (name: string) => screen.getByRole("button", { name });
    await expect.element(button("Add")).toHaveAccessibleDescription("Saved. Adds a stop.");
    await expect.element(button("Copy")).toHaveAccessibleDescription("Copies the trip.");
    await expect.element(tip()).not.toHaveAttribute("aria-hidden");
    const ids = [...document.querySelectorAll('[role="tooltip"]')].map(({ id }) => id);
    expect(new Set(ids).size).toBe(2);
  });

  it("adds nothing when the text is empty", async () => {
    const screen = await render(
      <Tooltip text=" ">
        <Button>Add</Button>
      </Tooltip>,
    );
    expect(document.querySelector('[role="tooltip"]')).toBe(null);
    await expect
      .element(screen.getByRole("button", { name: "Add" }))
      .not.toHaveAttribute("aria-describedby");
  });
});

interface Place {
  box: DOMRect;
  tip: DOMRect;
}

/** Opens a tooltip with its button at a place on the screen, and measures both. */
async function placeAt(
  style: React.CSSProperties,
  placement?: TooltipPlacement,
  { text = LONG, dir = "ltr" } = {},
): Promise<Place> {
  const screen = await render(
    <div dir={dir} style={{ position: "fixed", ...style }}>
      <Tooltip text={text} {...(placement ? { placement } : {})}>
        <Button iconOnly aria-label="Add">
          +
        </Button>
      </Tooltip>
    </div>,
  );
  await userEvent.keyboard("{F2}");
  const button = query("button", screen.container);
  button.focus({ focusVisible: true });
  await expect.poll(isOpen).toBe(true);
  return { box: button.getBoundingClientRect(), tip: tip().getBoundingClientRect() };
}

/** Which side of the button the tooltip is on, if it's 4px away and centered or shifted. */
function sideOf({ box, tip: at }: Place): string {
  const gaps = {
    top: box.top - at.bottom,
    bottom: at.top - box.bottom,
    left: box.left - at.right,
    right: at.left - box.right,
  };
  const found = Object.entries(gaps).find(([, gap]) => Math.abs(gap - 4) < 0.6);
  return found?.[0] ?? `none: ${JSON.stringify(gaps)}`;
}

/** Checks that the whole tooltip is on the screen, and how far it is from the sides. */
function expectOnScreen({ tip: at }: Place, side = 7.9): void {
  expect(at.left).toBeGreaterThanOrEqual(side);
  expect(at.right).toBeLessThanOrEqual(window.innerWidth - side);
  expect(at.top).toBeGreaterThanOrEqual(0);
  expect(at.bottom).toBeLessThanOrEqual(window.innerHeight);
}

/** Runs a test as a browser without anchor positioning would see the page. */
async function withoutAnchors(test: () => Promise<void>): Promise<void> {
  const removed: { sheet: CSSStyleSheet; index: number; text: string }[] = [];
  for (const sheet of document.styleSheets) {
    for (const [index, rule] of [...sheet.cssRules].entries()) {
      if (rule instanceof CSSSupportsRule && rule.conditionText.includes("--tl-tooltip")) {
        removed.push({ sheet, index, text: rule.cssText });
        sheet.deleteRule(index);
      }
    }
  }
  expect(removed).toHaveLength(1);
  const supports = vi.spyOn(CSS, "supports").mockReturnValue(false);
  try {
    await test();
  } finally {
    supports.mockRestore();
    for (const { sheet, index, text } of removed) {
      sheet.insertRule(text, index);
    }
  }
}

describe.each([
  ["with anchor positioning", async (test: () => Promise<void>) => test()],
  ["without anchor positioning", withoutAnchors],
])("where it shows, %s", (_label, run) => {
  it("is centered 4px above the element", async () =>
    run(async () => {
      const place = await placeAt({ top: 300, left: 600 });
      expect(sideOf(place)).toBe("top");
      expect(middle(tip())[0]).toBeCloseTo(place.box.left + place.box.width / 2, 0);
    }));

  it.each([
    ["bottom", "ltr", "bottom", 0],
    ["start", "ltr", "left", 1],
    ["end", "ltr", "right", 1],
    ["start", "rtl", "right", 1],
    ["end", "rtl", "left", 1],
  ] as const)("goes to the %s in %s text: %s", async (placement, dir, side, axis) =>
    run(async () => {
      const place = await placeAt({ top: 300, left: 600 }, placement, { dir });
      expect(sideOf(place)).toBe(side);
      expect(middle(tip())[axis]).toBeCloseTo(middle(query("button"))[axis], 0);
    }),
  );

  it.each([
    ["top", { top: 2, left: 600 }, "bottom"],
    ["bottom", { bottom: 2, left: 600 }, "top"],
    ["start", { top: 300, left: 20 }, "right"],
    ["end", { top: 300, right: 20 }, "left"],
  ] as const)("flips from %s where it doesn't fit", async (placement, style, side) =>
    run(async () => {
      const place = await placeAt(style, placement);
      expect(sideOf(place)).toBe(side);
      expectOnScreen(place, 0);
    }),
  );

  it.each([
    ["top", { top: 300, left: 4 }, "top"],
    ["top", { top: 300, right: 4 }, "top"],
    ["bottom", { top: 300, right: 4 }, "bottom"],
    ["start", { top: 300, left: 170 }, "top"],
    ["end", { top: 2, left: 170 }, "bottom"],
  ] as const)("at 390px, from %s, stays on screen: %o", async (placement, style, side) =>
    run(async () => {
      await page.viewport(390, 700);
      const place = await placeAt(style, placement);
      expect(sideOf(place)).toBe(side);
      expectOnScreen(place);
      expect(place.tip.width).toBeLessThanOrEqual(256);
    }),
  );
});

it("isn't cut off by a scrolling parent", async () => {
  const place = await placeAt({ top: 300, left: 600, overflow: "auto", blockSize: 50 });
  expect(sideOf(place)).toBe("top");
  expect(document.elementFromPoint(...middle(tip()))).toBe(tip());
});

it("without anchor positioning, hides when a box inside the page scrolls, or on resize", async () =>
  withoutAnchors(async () => {
    const style = { top: 300, left: 600, overflow: "auto", blockSize: 20 };
    await placeAt(style);
    await wait(150);
    tip().closest<HTMLElement>("[dir]")?.scrollBy(0, 5);
    await expect.poll(isOpen).toBe(false);
    query("button").blur();
    query("button").focus({ focusVisible: true });
    expect(isOpen()).toBe(true);
    window.dispatchEvent(new Event("resize"));
    await expect.poll(isOpen).toBe(false);
  }));

it("without anchor positioning, hides when a box inside a sheet scrolls", async () =>
  withoutAnchors(async () => {
    await render(
      <Sheet open title="Trip" onClose={() => {}}>
        <div data-testid="scroller" style={{ overflow: "auto", blockSize: 100 }}>
          <div style={{ blockSize: 400 }}>
            <Tooltip text={LONG}>
              <Button iconOnly aria-label="Add">
                +
              </Button>
            </Tooltip>
          </div>
        </div>
      </Sheet>,
    );
    await userEvent.keyboard("{F2}");
    const button = query('[aria-label="Add"]');
    button.blur();
    button.focus({ focusVisible: true });
    await expect.poll(isOpen).toBe(true);
    await wait(150);
    query('[data-testid="scroller"]').scrollBy(0, 5);
    await expect.poll(isOpen).toBe(false);
  }));

describe("the look", () => {
  it("is a small ink label that wraps", async () => {
    const place = await placeAt({ top: 300, left: 600 });
    const style = getComputedStyle(tip());
    expect(paint(style.backgroundColor)).toEqual(resolveToken("foreground"));
    expect(paint(style.color)).toEqual(resolveToken("card"));
    expect([style.fontSize, style.padding, style.borderRadius]).toEqual(["12px", "4px 8px", "8px"]);
    expect(style.boxShadow).not.toBe("none");
    expect(place.tip.width).toBeLessThanOrEqual(256);
    expect(place.tip.height).toBeGreaterThan(35);
  });

  it("fades in, but not under reduced motion", async () => {
    noMotion.disabled = true;
    try {
      await placeAt({ top: 300, left: 600 });
      const style = getComputedStyle(tip());
      expect([style.animationName, style.animationDuration]).toEqual(["tl-tooltip-fade", "0.15s"]);
      await setMedia({ "prefers-reduced-motion": "reduce" });
      expect(style.animationName).toBe("none");
    } finally {
      noMotion.disabled = false;
      await setMedia({});
    }
  });

  it.each(PALETTES.flatMap((palette) => THEMES.map((theme) => [palette, theme] as const)))(
    "keeps its text at 4.5:1 in %s, %s",
    async (palette, theme) => {
      root.dataset["palette"] = palette;
      root.dataset["theme"] = theme;
      await placeAt({ top: 300, left: 600 });
      expect(textContrast(tip())).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("follows the mode of its own section", async () => {
    root.dataset["theme"] = "light";
    await render(
      <div data-palette="olympic-coast" data-theme="dark" data-testid="dark">
        <More />
      </div>,
    );
    const fill = paint(getComputedStyle(tip()).backgroundColor);
    expect(fill).toEqual(resolveToken("foreground", query('[data-testid="dark"]')));
    expect(fill).not.toEqual(resolveToken("foreground"));
  });
});

/** Buttons of several sizes, each in a tooltip or not. */
const buttons = (wrap: boolean) =>
  (["xs", "md", "lg"] as const).map((size) => {
    const button = (
      <Button key={size} size={size}>
        Add stop
      </Button>
    );
    return wrap ? (
      <Tooltip key={size} text={LONG}>
        {button}
      </Tooltip>
    ) : (
      button
    );
  });

describe("around its element", () => {
  it("doesn't move or resize it in a row or in a line of text", async () => {
    const layouts: React.CSSProperties[] = [
      { display: "flex", gap: 8, blockSize: 90 },
      { display: "grid", gap: 8, justifyItems: "start" },
      { display: "block" },
    ];
    const screen = await render(
      <>
        {layouts.flatMap((style) =>
          [false, true].map((wrap) => (
            <div key={`${style.display}-${wrap}`} data-row style={style}>
              {buttons(wrap)}
            </div>
          )),
        )}
      </>,
    );
    const rows = [...screen.container.querySelectorAll("[data-row]")].map((row) => {
      const from = row.getBoundingClientRect();
      return [...row.querySelectorAll("button")].map((button) => {
        const at = button.getBoundingClientRect();
        return [at.left - from.left, at.top - from.top, at.width, at.height].map(Math.round);
      });
    });
    expect(rows).toHaveLength(6);
    expect([rows[1], rows[3], rows[5]]).toEqual([rows[0], rows[2], rows[4]]);
  });

  it("can be full width, and passes other props, a class and a ref on", async () => {
    const ref = vi.fn<(element: HTMLSpanElement | null) => void>();
    await render(
      <div style={{ inlineSize: 300 }}>
        <Tooltip
          text={LONG}
          ref={ref}
          className="mine"
          data-testid="box"
          style={{ inlineSize: "100%" }}
        >
          <Button style={{ inlineSize: "100%" }}>Add stop</Button>
        </Tooltip>
      </div>,
    );
    expect(query("button").getBoundingClientRect().width).toBe(300);
    const box = query('[data-testid="box"]');
    expect(box.className).toBe("tl-tooltip mine");
    expect(ref).toHaveBeenCalledWith(box);
  });
});

describe("on a menu's button", () => {
  const onSelect = vi.fn<() => void>();

  async function renderMenu(): Promise<{ button: HTMLElement; menuOpen: () => boolean }> {
    onSelect.mockClear();
    await render(
      <div style={{ padding: 100 }}>
        <Menu
          label="File actions"
          items={[{ label: "Rename", onSelect }]}
          renderTrigger={(props) => (
            <Tooltip text="More options">
              <Button {...props} iconOnly aria-label="More options">
                <svg viewBox="0 0 16 16" />
              </Button>
            </Tooltip>
          )}
        />
      </div>,
    );
    return {
      button: query('[aria-haspopup="menu"]'),
      menuOpen: () => query('[role="menu"]').matches(":popover-open"),
    };
  }

  it("opens and closes the menu by keyboard, and shows again when focus returns", async () => {
    const { button, menuOpen } = await renderMenu();
    await userEvent.tab();
    expect(isOpen()).toBe(true);
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(menuOpen).toBe(true);
    await expect.poll(isOpen).toBe(false);
    await userEvent.keyboard("{Escape}");
    await expect.poll(menuOpen).toBe(false);
    expect(document.activeElement).toBe(button);
    await expect.poll(isOpen).toBe(true);
    await userEvent.keyboard("{Enter}");
    await expect.poll(menuOpen).toBe(true);
    await focusInside(() => query('[role="menu"]'));
    await userEvent.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  // An iPhone has no mouse.
  it.skipIf(isIphone)("with a mouse, stays away from the open menu, and after it", async () => {
    const { button, menuOpen } = await renderMenu();
    await hoverOpen(button);
    await userEvent.click(button);
    await expect.poll(menuOpen).toBe(true);
    expect(isOpen()).toBe(false);
    await commands.glideMouse(600, 600);
    await hover(button);
    await wait(600);
    expect(isOpen()).toBe(false);
    await userEvent.click(query('[role="menuitem"]'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(menuOpen()).toBe(false);
    await wait(100);
    expect(isOpen()).toBe(false);
  });
});

/** A button that a checkbox disables. */
function CanBeDisabled(): React.ReactNode {
  const [off, setOff] = useState(false);
  return (
    <>
      <Tooltip text="More options">
        <Button disabled={off}>More</Button>
      </Tooltip>
      <input aria-label="off" type="checkbox" onChange={() => setOff(true)} />
    </>
  );
}

it("stays away after a click, even with a modifier key pressed since", async () => {
  await render(
    <>
      <button type="button">Elsewhere</button>
      <Tooltip text="More options">
        <Input aria-label="Name" />
      </Tooltip>
    </>,
  );
  await userEvent.click(page.getByRole("button", { name: "Elsewhere" }));
  await userEvent.keyboard("{Shift}");
  // A field always counts as focused by the keyboard.
  query("input").focus();
  await wait(200);
  expect(isOpen()).toBe(false);
});

it("hides when its element is disabled while it shows", async () => {
  await render(<CanBeDisabled />);
  await userEvent.tab();
  expect(isOpen()).toBe(true);
  query("input").click();
  await expect.poll(isOpen).toBe(false);
});

// Only Chromium warns, and only its DevTools can read the page's log.
describe.skipIf(!isChromium)("the browser's log", () => {
  it("has no warning about position-visibility", async () => {
    const said: string[] = [];
    cdp().on("Log.entryAdded", ({ entry }: { entry: { text: string } }) => {
      if (entry.text.includes("position-visibility")) {
        said.push(entry.text);
      }
    });
    // This sends everything logged so far, from when the stylesheets loaded.
    await cdp().send("Log.enable");
    await render(<More />);
    query("button").focus();
    await wait(200);
    expect(said).toEqual([]);
    // The log does hear one, from a rule with the old spelling.
    const old = document.createElement("style");
    old.textContent = ".old { position-visibility: anchors-visible; }";
    document.head.append(old);
    await expect.poll(() => said.length).toBe(1);
    old.remove();
    await cdp().send("Log.disable");
  });
});
