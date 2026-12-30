// Popover in a real browser: roles, focus, closing, placement, look and contrast.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import { setMedia } from "../../../test/emulate.js";
import { focusInside } from "../../../test/find.js";
import { paint } from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button } from "../button/Button.js";
import { Input } from "../field/Input.js";
import { Menu } from "../menu/Menu.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import { Popover, type PopoverProps, type PopoverTriggerProps } from "./Popover.js";

const root = document.documentElement;

// Read final state colors and places, not values partway through an animation.
const noMotion = document.createElement("style");
noMotion.textContent =
  "*, *::before, *::after { transition: none !important; animation: none !important; }";
document.head.append(noMotion);

/** The focused element's accessible label, or its text, or "page". */
function focused(): string {
  const element = document.activeElement;
  if (element === null || element === document.body) {
    return "page";
  }
  return element.getAttribute("aria-label") ?? element.textContent;
}

/** Finds an element or fails the test. */
function query(selector: string, within: ParentNode = document): HTMLElement {
  const element = within.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`no ${selector}`);
  }
  return element;
}

/** The first popover's panel. */
const panel = (): HTMLElement => query(".tl-popover__panel");

/** The first popover's button. */
const trigger = (): HTMLElement => query('[aria-haspopup="dialog"]');

/** Whether the first popover's panel is open. */
const isOpen = (): boolean => panel().matches(":popover-open");

/** Opens the first popover with its button, by the keyboard. */
async function openIt(): Promise<void> {
  trigger().focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(isOpen).toBe(true);
  await focusInside(panel);
}

/** Waits a frame, for anything the popover does once focus has moved. */
const nextFrame = async (): Promise<void> =>
  new Promise((done) => requestAnimationFrame(() => done()));

/** A column's text filter: a field and a Clear button. */
const TEXT_FILTER: PopoverProps["children"] = (
  <>
    <Input aria-label="Trail contains" placeholder="Contains…" />
    <p>Matches part of a trail's name.</p>
    <button type="button">Clear</button>
  </>
);

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
});

describe("opening", () => {
  it("is an outline button that opens a named, non-modal dialog and focuses its first control", async () => {
    const screen = await render(<Popover label="Filter Trail">{TEXT_FILTER}</Popover>);
    const button = screen.getByRole("button", { name: "Filter Trail", exact: true });
    expect(button.element().dataset["variant"]).toBe("outline");
    expect(button.element().textContent).toBe("Filter Trail▾");
    await expect.element(button).toHaveAttribute("aria-haspopup", "dialog");
    await expect.element(button).toHaveAttribute("aria-expanded", "false");
    expect(isOpen()).toBe(false);
    await button.click();
    await expect.element(button).toHaveAttribute("aria-expanded", "true");
    const dialog = screen.getByRole("dialog", { name: "Filter Trail" });
    await expect.element(dialog).toBeVisible();
    expect(button.element().getAttribute("aria-controls")).toBe(dialog.element().id);
    expect(dialog.element().hasAttribute("aria-modal")).toBe(false);
    await expect.poll(focused).toBe("Trail contains");
  });

  it("focuses the chosen radio option, skipping disabled, hidden and untabbable controls", async () => {
    await render(
      <Popover label="Filter Last report">
        <button type="button" disabled>
          Off
        </button>
        <button type="button" hidden>
          Hidden
        </button>
        <span tabIndex={-1}>Not in the tab order</span>
        <Menu
          label="More"
          items={[{ label: "Copy", onSelect: () => {} }]}
          renderTrigger={() => null}
        />
        <fieldset>
          <legend>Last report</legend>
          {["Any time", "Last 7 days", "This month"].map((when) => (
            <label key={when}>
              <input
                type="radio"
                name="when"
                aria-label={when}
                defaultChecked={when === "Last 7 days"}
              />
              {when}
            </label>
          ))}
        </fieldset>
      </Popover>,
    );
    await openIt();
    await expect.poll(focused).toBe("Last 7 days");
  });

  it("focuses the first radio option when none is chosen", async () => {
    await render(
      <Popover label="Filter Last report">
        {["Any time", "Last 7 days"].map((when) => (
          <input key={when} type="radio" name="when" aria-label={when} />
        ))}
      </Popover>,
    );
    await openIt();
    await expect.poll(focused).toBe("Any time");
  });

  it("focuses the panel itself when it holds no control", async () => {
    await render(<Popover label="Trail notes">Cedar Hollow is closed after dark.</Popover>);
    await openIt();
    await expect.poll(() => document.activeElement).toBe(panel());
    expect(getComputedStyle(panel()).outlineStyle).toBe("none");
  });

  it("opens from the app's own button, which gets every prop and the ref", async () => {
    let given: PopoverTriggerProps | undefined;
    const screen = await render(
      <Popover
        label="Filter Region"
        renderTrigger={(props) => {
          given = props;
          return (
            <Button {...props} variant="ghost" iconOnly aria-label="Filter Region, 2 selected">
              <svg viewBox="0 0 16 16" />
            </Button>
          );
        }}
      >
        {TEXT_FILTER}
      </Popover>,
    );
    expect(screen.getByRole("button").elements()).toHaveLength(1);
    const button = screen.getByRole("button", { name: "Filter Region, 2 selected" });
    expect(given?.ref.current).toBe(button.element());
    await expect.element(button).toHaveAttribute("aria-haspopup", "dialog");
    await expect.element(button).toHaveAttribute("aria-expanded", "false");
    expect(button.element().getAttribute("aria-controls")).toBe(panel().id);
    await button.click();
    await expect.element(button).toHaveAttribute("aria-expanded", "true");
    await expect.poll(focused).toBe("Trail contains");
  });

  it("can't be opened while disabled", async () => {
    const screen = await render(
      <Popover label="Filter Trail" disabled>
        {TEXT_FILTER}
      </Popover>,
    );
    const button = screen.getByRole("button", { name: "Filter Trail" });
    await expect.element(button).toBeDisabled();
    await button.click({ force: true });
    expect(isOpen()).toBe(false);
  });

  it("passes other props, a class and a ref to the outer element", async () => {
    let outer: HTMLDivElement | null = null;
    await render(
      <Popover
        label="Filter Trail"
        className="mine"
        data-testid="outer"
        ref={(element) => {
          outer = element;
        }}
      >
        {TEXT_FILTER}
      </Popover>,
    );
    const element = query('[data-testid="outer"]');
    expect(element.className).toBe("tl-popover mine");
    expect(outer).toBe(element);
  });
});

describe("closing", () => {
  it.each([
    ["its first control", []],
    ["a later control", ["{Tab}"]],
  ])("with Escape from %s gives focus back to the button", async (_where, keys) => {
    await render(<Popover label="Filter Trail">{TEXT_FILTER}</Popover>);
    await openIt();
    await expect.poll(focused).toBe("Trail contains");
    for (const key of keys) {
      // oxlint-disable-next-line no-await-in-loop -- keys go one after another
      await userEvent.keyboard(key);
    }
    await userEvent.keyboard("{Escape}");
    await expect.poll(isOpen).toBe(false);
    expect(focused()).toBe("Filter Trail▾");
    await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("with a second press of the button", async () => {
    const screen = await render(<Popover label="Filter Trail">{TEXT_FILTER}</Popover>);
    const button = screen.getByRole("button", { name: "Filter Trail" });
    await button.click();
    await expect.poll(isOpen).toBe(true);
    await button.click();
    await expect.poll(isOpen).toBe(false);
    await expect.element(button).toHaveAttribute("aria-expanded", "false");
  });

  it("with Escape closes a menu inside it first, then the panel", async () => {
    await render(
      <Popover label="Filter Status">
        <Menu label="Presets" items={[{ label: "Open only", onSelect: () => {} }]} />
        <button type="button">Clear</button>
      </Popover>,
    );
    await openIt();
    await expect.poll(focused).toBe("Presets▾");
    await userEvent.keyboard("{Enter}");
    await expect.poll(focused).toBe("Open only");
    await userEvent.keyboard("{Escape}");
    await expect.poll(focused).toBe("Presets▾");
    expect(isOpen()).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(isOpen).toBe(false);
    expect(focused()).toBe("Filter Status▾");
  });

  it("with a click on another control focuses that control", async () => {
    const screen = await render(
      <>
        <Popover label="Filter Trail">{TEXT_FILTER}</Popover>
        <input aria-label="Search" style={{ marginInlineStart: "600px" }} />
      </>,
    );
    await openIt();
    await screen.getByRole("textbox", { name: "Search" }).click();
    await expect.poll(isOpen).toBe(false);
    expect(focused()).toBe("Search");
    await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("with a click on the page gives focus back to the button", async () => {
    await render(
      <>
        <Popover label="Filter Trail">{TEXT_FILTER}</Popover>
        <p style={{ marginBlockStart: "400px" }}>Trail reports</p>
      </>,
    );
    await openIt();
    await userEvent.click(query("p:last-child"));
    await expect.poll(isOpen).toBe(false);
    await expect.poll(focused).toBe("Filter Trail▾");
    await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("not with a click inside: on its text, its controls, a menu or a tooltip", async () => {
    const onSelect = vi.fn<() => void>();
    const screen = await render(
      <Popover label="Filter Trail">
        {TEXT_FILTER}
        <Menu label="Presets" items={[{ label: "Open only", onSelect }]} />
        <Tooltip text="Clears this filter.">
          <button type="button">Reset</button>
        </Tooltip>
      </Popover>,
    );
    await openIt();
    await userEvent.click(query("p", panel()));
    await screen.getByRole("textbox", { name: "Trail contains" }).click();
    await screen.getByRole("button", { name: "Reset" }).hover();
    await expect
      .poll(() => document.querySelector('[popover="manual"]:popover-open'))
      .not.toBe(null);
    await userEvent.click(query('[popover="manual"]:popover-open'));
    await screen.getByRole("button", { name: "Presets" }).click();
    await screen.getByRole("menuitem", { name: "Open only" }).click();
    expect(onSelect).toHaveBeenCalledOnce();
    await nextFrame();
    expect(isOpen()).toBe(true);
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
  });

  it("not when the window loses focus", async () => {
    await render(<Popover label="Filter Trail">{TEXT_FILTER}</Popover>);
    await openIt();
    // Another window or tab takes focus: the field loses it with nothing in the page gaining it. A
    // test can't switch windows, so this sends the event the browser sends then.
    document.activeElement?.dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, relatedTarget: null }),
    );
    await nextFrame();
    expect(isOpen()).toBe(true);
  });

  it("with close(), which gives focus back to the button", async () => {
    const onPick = vi.fn<(when: string) => void>();
    const screen = await render(
      <Popover label="Filter Last report">
        {(close) => (
          <button
            type="button"
            onClick={() => {
              onPick("Last 7 days");
              close();
            }}
          >
            Last 7 days
          </button>
        )}
      </Popover>,
    );
    await openIt();
    await screen.getByRole("button", { name: "Last 7 days" }).click();
    await expect.poll(isOpen).toBe(false);
    expect(focused()).toBe("Filter Last report▾");
    await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(onPick).toHaveBeenCalledWith("Last 7 days");
  });
});

/** A popover between two buttons. */
function between(children: PopoverProps["children"] = TEXT_FILTER): React.ReactNode {
  return (
    <>
      <button type="button">Before</button>
      <Popover label="Filter Trail">{children}</Popover>
      <button type="button">After</button>
    </>
  );
}

describe("Tab", () => {
  it("moves through the controls, then out of the panel, which closes", async () => {
    await render(between());
    await openIt();
    await expect.poll(focused).toBe("Trail contains");
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Clear");
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("After");
    await expect.poll(isOpen).toBe(false);
    await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("with Shift goes back to the button and leaves the panel open", async () => {
    await render(between());
    await openIt();
    await expect.poll(focused).toBe("Trail contains");
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(focused()).toBe("Filter Trail▾");
    await nextFrame();
    expect(isOpen()).toBe(true);
  });

  it("from a menu inside closes only the menu", async () => {
    await render(
      between(
        <>
          <Menu label="Presets" items={[{ label: "Open only", onSelect: () => {} }]} />
          <button type="button">Clear</button>
        </>,
      ),
    );
    await openIt();
    await userEvent.keyboard("{Enter}");
    await expect.poll(focused).toBe("Open only");
    await userEvent.keyboard("{Tab}");
    expect(focused()).toBe("Clear");
    await nextFrame();
    expect(isOpen()).toBe(true);
    expect(query('[role="menu"]').matches(":popover-open")).toBe(false);
  });
});

/** A checklist that keeps its own state and drops a region once it's ticked. */
function Checklist(): React.ReactNode {
  const [regions, setRegions] = useState(["Coast", "Foothills"]);
  return regions.map((region) => (
    <label key={region}>
      <input
        type="checkbox"
        aria-label={region}
        onChange={() => setRegions((now) => now.filter((other) => other !== region))}
      />
      {region}
    </label>
  ));
}

describe("edge cases", () => {
  it("starts on the first control that shows in Safari 17.0 to 17.3, which has no checkVisibility", async () => {
    const own = Object.getOwnPropertyDescriptor(Element.prototype, "checkVisibility");
    if (own === undefined) {
      throw new Error("no checkVisibility to take away");
    }
    Reflect.deleteProperty(Element.prototype, "checkVisibility");
    try {
      await render(
        <Popover label="Filter Trail">
          <button type="button" style={{ display: "none" }}>
            Hidden
          </button>
          <button type="button">Clear</button>
        </Popover>,
      );
      await openIt();
      expect(focused()).toBe("Clear");
    } finally {
      Object.defineProperty(Element.prototype, "checkVisibility", own);
    }
  });

  it("closes when it's disabled while open", async () => {
    const screen = await render(<Popover label="Filter Trail">{TEXT_FILTER}</Popover>);
    await openIt();
    await screen.rerender(
      <Popover label="Filter Trail" disabled>
        {TEXT_FILTER}
      </Popover>,
    );
    await expect.poll(isOpen).toBe(false);
    await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
    // A disabled button can't take focus, so it falls back to the page (D-294).
    await expect.poll(focused).toBe("page");
  });

  it("moves focus to the panel, which stays open, when the focused control goes away", async () => {
    await render(
      <Popover label="Filter Region">
        <Checklist />
      </Popover>,
    );
    await openIt();
    await expect.poll(focused).toBe("Coast");
    await userEvent.keyboard(" ");
    await expect.poll(() => document.activeElement).toBe(panel());
    await nextFrame();
    expect(isOpen()).toBe(true);
    expect(query('input[type="checkbox"]').getAttribute("aria-label")).toBe("Foothills");
  });
});

interface Place {
  button: DOMRect;
  panel: DOMRect;
}

/** A form as wide as a number-range filter's. */
const RANGE = (
  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
    <Input aria-label="Minimum distance" placeholder="Min" style={{ inlineSize: 96 }} />
    to
    <Input aria-label="Maximum distance" placeholder="Max" style={{ inlineSize: 96 }} />
  </div>
);

/** Opens the popover with its button at a place on the screen, and measures both. */
async function placeAt(
  style: React.CSSProperties,
  children: PopoverProps["children"] = RANGE,
  dir = "ltr",
): Promise<Place> {
  await render(
    <div dir={dir} style={{ position: "fixed", ...style }}>
      <Popover label="Filter Distance">{children}</Popover>
    </div>,
  );
  trigger().click();
  await expect.poll(isOpen).toBe(true);
  return {
    button: trigger().getBoundingClientRect(),
    panel: panel().getBoundingClientRect(),
  };
}

/** Checks that the whole panel is on the screen, 8px or more inside. */
function expectOnScreen({ panel: box }: Place): void {
  expect(box.left).toBeGreaterThanOrEqual(8);
  expect(box.top).toBeGreaterThanOrEqual(8);
  expect(box.right).toBeLessThanOrEqual(window.innerWidth - 8);
  expect(box.bottom).toBeLessThanOrEqual(window.innerHeight - 8);
}

describe.each(["ltr", "rtl"])("where it opens, in %s text", (dir) => {
  const rtl = dir === "rtl";
  /** The button's start edge, `px` from the window's start edge. */
  const fromStart = (px: number): React.CSSProperties => (rtl ? { right: px } : { left: px });
  /** The button's end edge, `px` from the window's end edge. */
  const fromEnd = (px: number): React.CSSProperties => (rtl ? { left: px } : { right: px });
  const startOf = (box: DOMRect): number => (rtl ? box.right : box.left);
  const endOf = (box: DOMRect): number => (rtl ? box.left : box.right);

  it("is 4px below the button, at its start edge", async () => {
    const place = await placeAt({ top: 100, ...fromStart(300) }, RANGE, dir);
    expect(place.panel.top - place.button.bottom).toBeCloseTo(4, 0);
    expect(startOf(place.panel)).toBeCloseTo(startOf(place.button), 0);
    expectOnScreen(place);
  });

  it("lines up with the button's end edge near the window's end", async () => {
    const place = await placeAt({ top: 100, ...fromEnd(8) }, RANGE, dir);
    expect(place.panel.top - place.button.bottom).toBeCloseTo(4, 0);
    expect(endOf(place.panel)).toBeCloseTo(endOf(place.button), 0);
    expectOnScreen(place);
  });

  it("opens above the button near the bottom, at the end corner too", async () => {
    const place = await placeAt({ bottom: 8, ...fromEnd(8) }, RANGE, dir);
    expect(place.button.top - place.panel.bottom).toBeCloseTo(4, 0);
    expect(endOf(place.panel)).toBeCloseTo(endOf(place.button), 0);
    expectOnScreen(place);
  });

  it.each([8, 120, 220])("stays on a 390px screen, from %spx", async (start) => {
    await page.viewport(390, 800);
    const place = await placeAt({ top: 100, ...fromStart(start) }, RANGE, dir);
    // The panel lines up with its button, so the button itself keeps 8px from the edges.
    expect(Math.min(place.button.left, 390 - place.button.right)).toBeGreaterThanOrEqual(8);
    expectOnScreen(place);
    expect(place.panel.top - place.button.bottom).toBeCloseTo(4, 0);
  });

  it("spans a window narrower than it, 12px from each edge", async () => {
    await page.viewport(300, 700);
    const wide = (
      <p style={{ inlineSize: 400 }}>Shows trails whose last report is inside the range.</p>
    );
    const place = await placeAt({ top: 100, ...fromStart(110) }, wide, dir);
    expectOnScreen(place);
    expect(place.panel.left).toBeCloseTo(12, 0);
    expect(place.panel.right).toBeCloseTo(288, 0);
  });

  it.each([
    ["below", { top: 100 }],
    ["above", { bottom: 8 }],
  ])("scrolls when it's too tall, %s", async (where, style) => {
    await page.viewport(1280, 600);
    const tall = Array.from({ length: 30 }, (_, index) => (
      <label key={index} style={{ display: "block" }}>
        <input type="checkbox" /> Region {index + 1}
      </label>
    ));
    const place = await placeAt({ ...style, ...fromStart(300) }, tall, dir);
    expectOnScreen(place);
    expect(panel().scrollHeight).toBeGreaterThan(panel().clientHeight);
    const gap =
      where === "below"
        ? place.panel.top - place.button.bottom
        : place.button.top - place.panel.bottom;
    expect(gap).toBeCloseTo(4, 0);
  });
});

it("isn't cut off by a scrolling parent", async () => {
  const place = await placeAt({ top: 100, left: 300, overflow: "auto", blockSize: 40 });
  const { left, bottom } = place.panel;
  expect(document.elementFromPoint(left + 20, bottom - 20)?.closest('[role="dialog"]')).toBe(
    panel(),
  );
});

it("shows along the foot of the screen without anchor positioning", async () => {
  // Remove the @supports block, as a browser without it would skip it.
  const removed: { sheet: CSSStyleSheet; index: number; text: string }[] = [];
  for (const sheet of document.styleSheets) {
    for (const [index, rule] of [...sheet.cssRules].entries()) {
      if (rule instanceof CSSSupportsRule && rule.conditionText.includes("--tl-popover")) {
        removed.push({ sheet, index, text: rule.cssText });
        sheet.deleteRule(index);
      }
    }
  }
  expect(removed).toHaveLength(1);
  try {
    await page.viewport(390, 700);
    const place = await placeAt({ top: 20, left: 20 });
    expectOnScreen(place);
    expect(place.panel.bottom).toBeCloseTo(700 - 12, 0);
    expect(place.panel.left).toBeCloseTo(390 - place.panel.right, 0);
  } finally {
    for (const { sheet, index, text } of removed) {
      sheet.insertRule(text, index);
    }
  }
});

describe("the look", () => {
  it("is a bordered panel at least 13rem wide, with room around its content", async () => {
    await placeAt({ top: 100, left: 300 }, "Closed");
    const style = getComputedStyle(panel());
    expect(paint(style.backgroundColor)).toEqual(resolveToken("popover"));
    expect(paint(style.color)).toEqual(resolveToken("popover-foreground"));
    expect(paint(style.borderTopColor)).toEqual(resolveToken("popover-border"));
    expect([style.borderTopWidth, style.borderRadius, style.paddingTop]).toEqual([
      "1px",
      "10px",
      "12px",
    ]);
    expect(style.boxShadow).not.toBe("none");
    expect(panel().getBoundingClientRect().width).toBe(208);
  });

  it("is at most 20rem wide, and its content wraps", async () => {
    await placeAt(
      { top: 100, left: 300 },
      "Shows only trails whose last report falls inside the dates chosen here, oldest first.",
    );
    expect(panel().getBoundingClientRect().width).toBe(320);
  });

  it("fades in, but not under reduced motion", async () => {
    await render(<Popover label="Filter Trail">{TEXT_FILTER}</Popover>);
    noMotion.disabled = true;
    try {
      await openIt();
      const style = getComputedStyle(panel());
      expect([style.animationName, style.animationDuration]).toEqual(["tl-popover-fade", "0.15s"]);
      await setMedia({ "prefers-reduced-motion": "reduce" });
      expect(style.animationName).toBe("none");
    } finally {
      noMotion.disabled = false;
      await setMedia({});
    }
  });

  it("follows the mode of its own section", async () => {
    root.dataset.theme = "light";
    await render(
      <div data-palette="olympic-coast" data-theme="dark" data-testid="dark">
        <Popover label="Filter Trail">{TEXT_FILTER}</Popover>
      </div>,
    );
    await openIt();
    const fill = paint(getComputedStyle(panel()).backgroundColor);
    expect(fill).toEqual(resolveToken("popover", query('[data-testid="dark"]')));
    expect(fill).not.toEqual(resolveToken("popover"));
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  it("keeps its text at 4.5:1", async () => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
    await render(<Popover label="Filter Trail">{TEXT_FILTER}</Popover>);
    await openIt();
    const style = getComputedStyle(panel());
    const fill = paint(style.backgroundColor);
    expect(contrast(paint(style.color), fill)).toBeGreaterThanOrEqual(4.5);
  });
});
