// Menu in a real browser: roles, keyboard, focus, placement, geometry and contrast.
import "../../tokens.css";
import "../../components.css";
import { useState } from "react";
import { cdp, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, resolveToken } from "../../../test/color.js";
import {
  paint,
  parkPointer,
  sequentially,
  textContrast,
  whileForced,
  type ForcedState,
} from "../../../test/states.js";
import { PALETTES, THEMES } from "../../tokens/palettes.js";
import { Button } from "../button/Button.js";
import { Sheet } from "../sheet/Sheet.js";
import { Menu, type MenuItem, type MenuProps } from "./Menu.js";

const root = document.documentElement;

// Read final state colors, not values partway through a transition or animation.
const noMotion = document.createElement("style");
noMotion.textContent =
  "*, *::before, *::after { transition: none !important; animation: none !important; }";
document.head.append(noMotion);

const none = (): void => {};
const ITEMS: MenuProps["items"] = [
  { label: "Rename", onSelect: none },
  { label: "Copy", onSelect: none, disabled: true },
  { label: "Share", onSelect: none, icon: <svg viewBox="0 0 16 16" /> },
  "separator",
  { label: "Delete", onSelect: none, tone: "danger" },
];

/** A number of plain actions. */
function many(count: number, suffix = ""): MenuItem[] {
  return Array.from({ length: count }, (_, index) => ({
    label: `Action ${index + 1}${suffix}`,
    onSelect: none,
  }));
}

/** The focused element's text, or its accessible label. */
function focused(): string {
  const element = document.activeElement;
  return element === document.body
    ? "page"
    : (element?.getAttribute("aria-label") ?? element?.textContent ?? "");
}

/** Finds an element or fails the test. */
function query(selector: string, within: ParentNode = document): HTMLElement {
  const element = within.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`no ${selector}`);
  }
  return element;
}

/** Whether the first menu on the page is open. */
function isOpen(): boolean {
  return query('[role="menu"]').matches(":popover-open");
}

/** Focuses the first menu's button and opens the menu with a key. */
async function openWith(key: string, first = "Rename"): Promise<void> {
  query('[aria-haspopup="menu"]').focus();
  await userEvent.keyboard(key);
  await expect.poll(focused).toBe(first);
}

/** Presses keys one at a time and returns what has focus after each. */
async function press(keys: string[]): Promise<string[]> {
  return sequentially(keys, async (key) => {
    await userEvent.keyboard(key);
    return focused();
  });
}

beforeEach(async () => {
  await page.viewport(1280, 800);
  await parkPointer();
});

afterEach(async () => {
  root.removeAttribute("data-palette");
  root.removeAttribute("data-theme");
  await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: false });
});

describe("what it shows", () => {
  it("is an outline menu button that opens a named menu with every item in order", async () => {
    const screen = await render(<Menu label="File actions" items={ITEMS} />);
    const button = screen.getByRole("button", { name: "File actions", exact: true });
    expect(button.element().dataset["variant"]).toBe("outline");
    expect(button.element().textContent).toBe("File actions▾");
    await expect.element(button).toHaveAttribute("aria-haspopup", "menu");
    await expect.element(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("menuitem").elements()).toHaveLength(0);
    await button.click();
    await expect.element(button).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu", { name: "File actions" });
    await expect.element(menu).toBeVisible();
    expect(button.element().getAttribute("aria-controls")).toBe(menu.element().id);
    const rows = [...menu.element().children].map((row) => row.textContent || row.role);
    expect(rows).toEqual(["Rename", "Copy", "Share", "separator", "Delete"]);
    await expect
      .element(screen.getByRole("menuitem", { name: "Copy" }))
      .toHaveAttribute("aria-disabled", "true");
    await button.click();
    await expect.element(button).toHaveAttribute("aria-expanded", "false");
    expect(isOpen()).toBe(false);
  });

  it("gives each menu its own ID, and opening one closes the other", async () => {
    const screen = await render(
      <>
        <Menu label="First" items={ITEMS} />
        <Menu label="Second" items={ITEMS} />
      </>,
    );
    const ids = [...document.querySelectorAll('[role="menu"]')].map((menu) => menu.id);
    expect(new Set(ids).size).toBe(2);
    await screen.getByRole("button", { name: "First" }).click();
    await expect.element(screen.getByRole("menu", { name: "First" })).toBeVisible();
    await screen.getByRole("button", { name: "Second" }).click();
    await expect.element(screen.getByRole("menu", { name: "Second" })).toBeVisible();
    expect(document.querySelectorAll(":popover-open")).toHaveLength(1);
    await expect
      .element(screen.getByRole("button", { name: "First" }))
      .toHaveAttribute("aria-expanded", "false");
  });

  it("passes other props, a class and a ref to the outer element", async () => {
    const ref = vi.fn<(element: HTMLDivElement | null) => void>();
    await render(<Menu label="File" items={ITEMS} className="end" id="file-menu" ref={ref} />);
    expect(query("#file-menu").className).toBe("tl-menu end");
    expect(ref).toHaveBeenCalledWith(query("#file-menu"));
  });
});

it("opens from the app's own button, by pointer and keyboard", async () => {
  const onSelect = vi.fn<() => void>();
  const screen = await render(
    <Menu
      label="File actions"
      items={[{ label: "Rename", onSelect }]}
      renderTrigger={(props) => (
        <Button {...props} variant="ghost" iconOnly aria-label="More options">
          <svg viewBox="0 0 16 16" />
        </Button>
      )}
    />,
  );
  expect(screen.getByRole("button").elements()).toHaveLength(1);
  const button = screen.getByRole("button", { name: "More options" });
  await button.click();
  await expect.element(button).toHaveAttribute("aria-expanded", "true");
  await screen.getByRole("menuitem", { name: "Rename" }).click();
  expect(focused()).toBe("More options");
  await openWith("{ArrowDown}");
  await userEvent.keyboard("{Escape}");
  await expect.poll(isOpen).toBe(false);
  expect(focused()).toBe("More options");
  expect(onSelect).toHaveBeenCalledOnce();
});

/** A menu whose action opens a sheet. */
function RenameInSheet(): React.ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Menu label="File" items={[{ label: "Rename", onSelect: () => setOpen(true) }]} />
      <Sheet open={open} onClose={() => setOpen(false)} title="Rename file">
        <input aria-label="Name" />
      </Sheet>
    </>
  );
}

describe("choosing", () => {
  it.each([
    ["a click", async () => page.getByRole("menuitem", { name: "Rename" }).click()],
    ["Enter", async () => userEvent.keyboard("{Enter}")],
    ["Space", async () => userEvent.keyboard(" ")],
  ])("by %s closes the menu, focuses the button, then runs the action once", async (_l, choose) => {
    const seen: string[] = [];
    const onSelect = (): void => {
      seen.push(`${focused()}, ${isOpen() ? "open" : "closed"}`);
    };
    await render(<Menu label="File" items={[{ label: "Rename", onSelect }]} />);
    await openWith("{Enter}");
    await choose();
    expect(seen).toEqual(["File▾, closed"]);
    expect(isOpen()).toBe(false);
  });

  it("does nothing for a disabled item", async () => {
    const onSelect = vi.fn<() => void>();
    const screen = await render(
      <Menu label="File" items={[{ label: "Copy", onSelect, disabled: true }]} />,
    );
    await openWith("{Enter}", "Copy");
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await screen.getByRole("menuitem", { name: "Copy" }).click({ force: true });
    expect(onSelect).not.toHaveBeenCalled();
    expect(isOpen()).toBe(true);
  });

  it("doesn't choose the first item when Enter is held to open the menu", async () => {
    const onSelect = vi.fn<() => void>();
    await render(<Menu label="File" items={[{ label: "Rename", onSelect }]} />);
    await openWith("{Enter}");
    const held = new KeyboardEvent("keydown", {
      key: "Enter",
      repeat: true,
      bubbles: true,
      cancelable: true,
    });
    expect(query('[role="menuitem"]').dispatchEvent(held)).toBe(false);
  });

  it("gives focus back to the button after a sheet it opened closes", async () => {
    await render(<RenameInSheet />);
    await openWith("{Enter}");
    await userEvent.keyboard("{Enter}");
    await expect.poll(focused).toBe("Name");
    await userEvent.keyboard("{Escape}");
    await expect.poll(focused).toBe("File▾");
  });
});

describe("opening", () => {
  it.each([
    ["Enter", "{Enter}", "Rename"],
    ["Space", " ", "Rename"],
    ["Down", "{ArrowDown}", "Rename"],
    ["Up", "{ArrowUp}", "Delete"],
  ])("with %s focuses the right item, with a ring", async (_label, key, item) => {
    await render(<Menu label="File" items={ITEMS} />);
    await openWith(key, item);
    expect(document.activeElement?.matches(":focus-visible")).toBe(true);
    await userEvent.keyboard("{Escape}");
    // Up is forgotten: the next opening starts at the top again.
    await openWith("{Enter}");
  });

  it("with the pointer focuses the first item, without a ring", async () => {
    const screen = await render(<Menu label="File" items={ITEMS} />);
    await screen.getByRole("button", { name: "File" }).click();
    await expect.poll(focused).toBe("Rename");
    expect(document.activeElement?.matches(":focus-visible")).toBe(false);
  });
});

describe("the keys in the menu", () => {
  it("move between items, disabled ones included, and wrap", async () => {
    await render(<Menu label="File" items={ITEMS} />);
    await openWith("{Enter}");
    expect(
      await press([
        "{ArrowDown}",
        "{ArrowDown}",
        "{ArrowDown}",
        "{ArrowDown}",
        "{ArrowUp}",
        "{ArrowUp}",
        "{Home}",
        "{End}",
      ]),
    ).toEqual(["Copy", "Share", "Delete", "Rename", "Delete", "Share", "Rename", "Delete"]);
  });

  it("find items by their first letters, for 500ms, in any case", async () => {
    const labels = ["Move", "Copy", "Compress", "Share"];
    await render(<Menu label="File" items={labels.map((label) => ({ label, onSelect: none }))} />);
    await openWith("{Enter}", "Move");
    const type = (key: string, after: number): string => {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      now += after;
      Object.defineProperty(event, "timeStamp", { value: now });
      document.activeElement?.dispatchEvent(event);
      return focused();
    };
    let now = 10_000;
    // The same letter again steps through the matches.
    expect([type("c", 0), type("c", 100), type("C", 100)]).toEqual(["Copy", "Compress", "Copy"]);
    // After a pause a new word starts; its letters add up.
    expect([type("c", 600), type("o", 100), type("p", 100)]).toEqual([
      "Compress",
      "Compress",
      "Copy",
    ]);
    expect([type("s", 501), type("x", 600)]).toEqual(["Share", "Share"]);
  });

  it("leave combinations to the browser", async () => {
    await render(<Menu label="File" items={ITEMS} />);
    await openWith("{Enter}");
    const item = query('[role="menuitem"]');
    const handled = [
      { key: "d", ctrlKey: true },
      { key: "d", metaKey: true },
      { key: "ArrowDown", altKey: true },
      { key: "ArrowDown" },
    ].map(
      (init) =>
        !item.dispatchEvent(
          new KeyboardEvent("keydown", { ...init, bubbles: true, cancelable: true }),
        ),
    );
    expect(handled).toEqual([false, false, false, true]);
    expect(focused()).toBe("Copy");
  });
});

describe("closing", () => {
  it("with Escape gives focus back to the button", async () => {
    await render(<Menu label="File" items={ITEMS} />);
    await openWith("{Enter}");
    await userEvent.keyboard("{Escape}");
    await expect.poll(isOpen).toBe(false);
    expect(focused()).toBe("File▾");
  });

  it("with Escape inside a sheet leaves the sheet open", async () => {
    const onClose = vi.fn<() => void>();
    await render(
      <Sheet open onClose={onClose} title="File">
        <Menu label="Actions" items={ITEMS} />
      </Sheet>,
    );
    await openWith("{Enter}");
    await userEvent.keyboard("{Escape}");
    await expect.poll(isOpen).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => onClose.mock.calls.length).toBe(1);
  });

  it.each([
    ["{Tab}", "After"],
    ["{Shift>}{Tab}{/Shift}", "Before"],
  ])("with %s moves on from the button", async (key, next) => {
    await render(
      <>
        <button type="button">Before</button>
        <Menu label="File" items={ITEMS} />
        <button type="button">After</button>
      </>,
    );
    await openWith("{Enter}");
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard(key);
    expect(focused()).toBe(next);
    expect(isOpen()).toBe(false);
  });

  it("with a click outside runs no action and leaves focus where the click put it", async () => {
    const onSelect = vi.fn<() => void>();
    const screen = await render(
      <>
        <Menu label="File" items={[{ label: "Rename", onSelect }]} />
        <input aria-label="Search" style={{ marginInlineStart: "400px" }} />
      </>,
    );
    await openWith("{Enter}");
    await screen.getByRole("textbox", { name: "Search" }).click();
    await expect.poll(isOpen).toBe(false);
    expect(focused()).toBe("Search");
    expect(onSelect).not.toHaveBeenCalled();
  });
});

interface Place {
  button: DOMRect;
  menu: DOMRect;
}

/** Opens the menu with its button at a place on the screen, and measures both. */
async function placeAt(
  style: React.CSSProperties,
  items: MenuProps["items"] = ITEMS,
  dir = "ltr",
): Promise<Place> {
  await render(
    <div dir={dir} style={{ position: "fixed", ...style }}>
      <Menu label="File" items={items} />
    </div>,
  );
  query('[aria-haspopup="menu"]').click();
  await expect.poll(isOpen).toBe(true);
  return {
    button: query('[aria-haspopup="menu"]').getBoundingClientRect(),
    menu: query('[role="menu"]').getBoundingClientRect(),
  };
}

/** Checks that the whole menu is on the screen. */
function expectOnScreen({ menu }: Place): void {
  expect(menu.left).toBeGreaterThanOrEqual(0);
  expect(menu.top).toBeGreaterThanOrEqual(0);
  expect(menu.right).toBeLessThanOrEqual(window.innerWidth);
  expect(menu.bottom).toBeLessThanOrEqual(window.innerHeight);
}

describe("where it opens", () => {
  it("is 4px below the button, at its start edge", async () => {
    const { button, menu } = await placeAt({ insetBlockStart: 100, insetInlineStart: 300 });
    expect(menu.top - button.bottom).toBeCloseTo(4, 0);
    expect(menu.left).toBeCloseTo(button.left, 0);
  });

  it("is at the right edge in right-to-left text", async () => {
    const { button, menu } = await placeAt({ top: 100, left: 600 }, ITEMS, "rtl");
    expect(menu.top - button.bottom).toBeCloseTo(4, 0);
    expect(menu.right).toBeCloseTo(button.right, 0);
  });

  it("lines up with the button in a stretching row", async () => {
    const { button, menu } = await placeAt({
      top: 100,
      left: 300,
      display: "flex",
      blockSize: 200,
    });
    expect(menu.top - button.bottom).toBeCloseTo(4, 0);
  });

  it("flips above the button, and to its other edge, where it doesn't fit", async () => {
    const place = await placeAt({ bottom: 10, right: 10 });
    expect(place.button.top - place.menu.bottom).toBeCloseTo(4, 0);
    expect(place.menu.right).toBeCloseTo(place.button.right, 0);
    expectOnScreen(place);
  });

  it("isn't cut off by a scrolling parent", async () => {
    const place = await placeAt({ top: 100, left: 300, overflow: "auto", blockSize: 40 });
    expect(place.menu.bottom).toBeGreaterThan(150);
    const { left, bottom } = place.menu;
    expect(document.elementFromPoint(left + 20, bottom - 20)?.closest('[role="menu"]')).not.toBe(
      null,
    );
  });

  it.each([0, 120, 250])("stays on a 320px screen with wrapped labels, from x=%s", async (left) => {
    await page.viewport(320, 700);
    const label = "Send a copy of this file to everyone on the project team";
    const place = await placeAt({ top: 100, left }, [{ label, onSelect: none }]);
    expectOnScreen(place);
    expect(place.menu.top - place.button.bottom).toBeCloseTo(4, 0);
    expect(query('[role="menuitem"]').scrollWidth).toBe(query('[role="menuitem"]').clientWidth);
    expect(query(".tl-menu__label").getBoundingClientRect().height).toBeGreaterThan(30);
  });

  it.each([
    ["below", 100, 1280, 300],
    ["above", 500, 1280, 300],
    ["below, from the end", 100, 1280, 1200],
    ["above, on a phone", 500, 320, 120],
  ])("scrolls when it's too tall: %s", async (where, top, width, left) => {
    await page.viewport(width, 600);
    const items = many(30, " with a long name");
    const place = await placeAt({ top, left }, items);
    expectOnScreen(place);
    const menu = query('[role="menu"]');
    expect(menu.scrollHeight).toBeGreaterThan(menu.clientHeight);
    const gap = where.startsWith("below")
      ? place.menu.top - place.button.bottom
      : place.button.top - place.menu.bottom;
    expect(gap).toBeCloseTo(4, 0);
  });

  it("shows along the foot of the screen without anchor positioning", async () => {
    // Remove the @supports block, as a browser without it would skip it.
    const removed: { sheet: CSSStyleSheet; index: number; text: string }[] = [];
    for (const sheet of document.styleSheets) {
      for (const [index, rule] of [...sheet.cssRules].entries()) {
        if (rule instanceof CSSSupportsRule && rule.conditionText.includes("--tl-menu")) {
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
      expect(place.menu.bottom).toBeCloseTo(700 - 12, 0);
      expect(place.menu.left).toBeCloseTo(390 - place.menu.right, 0);
    } finally {
      for (const { sheet, index, text } of removed) {
        sheet.insertRule(text, index);
      }
    }
  });
});

describe("the look", () => {
  it("is a bordered panel of 36px rows, with danger, disabled and hovered ones", async () => {
    const screen = await render(<Menu label="File" items={ITEMS} />);
    await screen.getByRole("button", { name: "File" }).click();
    const item = (name: string): Element => screen.getByRole("menuitem", { name }).element();
    const list = getComputedStyle(query('[role="menu"]'));
    expect(paint(list.backgroundColor)).toEqual(resolveToken("popover"));
    expect(paint(list.borderTopColor)).toEqual(resolveToken("input"));
    expect([list.borderTopWidth, list.borderRadius]).toEqual(["1px", "10px"]);
    expect(list.boxShadow).not.toBe("none");
    const look = getComputedStyle(item("Share"));
    expect([look.fontSize, look.height]).toEqual(["14px", "36px"]);
    expect(query("svg", item("Share")).getBoundingClientRect().width).toBe(16);
    expect(paint(getComputedStyle(item("Delete")).color)).toEqual(resolveToken("danger"));
    expect(getComputedStyle(query(".tl-menu__label", item("Copy"))).opacity).toBe("0.5");
    const fill = (name: string): string => getComputedStyle(item(name)).backgroundColor;
    const clear = "rgba(0, 0, 0, 0)";
    expect([fill("Share"), fill("Copy")]).toEqual([clear, clear]);
    const hovered = await whileForced(item("Share"), ["hover"], () => paint(fill("Share")));
    expect(hovered).toEqual(resolveToken("muted"));
    expect(await whileForced(item("Copy"), ["hover"], () => fill("Copy"))).toBe(clear);
    const line = getComputedStyle(query('[role="separator"]'));
    expect([line.borderTopWidth, line.borderTopStyle]).toEqual(["1px", "solid"]);
  });

  it("fades in, but not under reduced motion", async () => {
    const screen = await render(<Menu label="File" items={ITEMS} />);
    noMotion.disabled = true;
    try {
      await screen.getByRole("button", { name: "File" }).click();
      const list = getComputedStyle(query('[role="menu"]'));
      expect([list.animationName, list.animationDuration]).toEqual(["tl-menu-fade", "0.15s"]);
      await cdp().send("Emulation.setEmulatedMedia", {
        features: [{ name: "prefers-reduced-motion", value: "reduce" }],
      });
      expect(list.animationName).toBe("none");
    } finally {
      noMotion.disabled = false;
      await cdp().send("Emulation.setEmulatedMedia", { features: [] });
    }
  });

  it.each([
    ["at phone width", async () => page.viewport(390, 800)],
    [
      "on a touch screen",
      async () =>
        cdp().send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 }),
    ],
  ])("has rows at least 44px tall %s", async (_label, setUp) => {
    await setUp();
    await placeAt({ top: 20, left: 20 });
    const heights = [...document.querySelectorAll('[role="menuitem"]')].map(
      (item) => item.getBoundingClientRect().height,
    );
    expect(heights).toHaveLength(4);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  });
});

const combinations = PALETTES.flatMap((palette) =>
  THEMES.map((theme) => [palette, theme] as const),
);
const STATES: ForcedState[][] = [[], ["hover"], ["hover", "active"]];

describe.each(combinations)("%s in %s mode", (palette, theme) => {
  it("keeps text at 4.5:1 and the ring and border at 3:1", async () => {
    root.dataset.palette = palette;
    root.dataset.theme = theme;
    const screen = await render(<Menu label="File" items={ITEMS} />);
    await screen.getByRole("button", { name: "File" }).click();
    const names = ["Rename", "Share", "Delete"];
    const checks = names.flatMap((name) => STATES.map((states) => ({ name, states })));
    const texts = await sequentially(checks, async ({ name, states }) => {
      const item = screen.getByRole("menuitem", { name }).element();
      const ratio = await whileForced(item, states, () => textContrast(item));
      return { what: `${name} ${states.join("+") || "rest"}`, ratio };
    });
    expect(texts.filter(({ ratio }) => ratio < 4.5)).toEqual([]);

    const item = screen.getByRole("menuitem", { name: "Share" }).element();
    const focus: ForcedState[] = ["focus", "focus-visible"];
    const rings = await sequentially([focus, [...focus, "hover" as const]], async (states) =>
      whileForced(item, states, () => {
        const style = getComputedStyle(item);
        const behind =
          style.backgroundColor === "rgba(0, 0, 0, 0)"
            ? resolveToken("popover")
            : paint(style.backgroundColor);
        return {
          shape: [style.outlineStyle, style.outlineWidth, style.outlineOffset].join(" "),
          visible: contrast(paint(style.outlineColor), behind) >= 3,
        };
      }),
    );
    const ring = { shape: "solid 2px -2px", visible: true };
    expect(rings).toEqual([ring, ring]);

    const border = paint(getComputedStyle(query('[role="menu"]')).borderTopColor);
    for (const surface of ["card", "background"]) {
      expect(contrast(border, resolveToken(surface))).toBeGreaterThanOrEqual(3);
    }
  });
});

it("follows the mode of its own section", async () => {
  root.dataset.theme = "light";
  const screen = await render(
    <div data-palette="olympic-coast" data-theme="dark" data-testid="dark">
      <Menu label="File" items={ITEMS} />
    </div>,
  );
  await screen.getByRole("button", { name: "File" }).click();
  const fill = paint(getComputedStyle(query('[role="menu"]')).backgroundColor);
  expect(fill).toEqual(resolveToken("popover", query('[data-testid="dark"]')));
  expect(fill).not.toEqual(resolveToken("popover"));
});

describe("edge cases", () => {
  it("disables the button when it's disabled or has no actions", async () => {
    const screen = await render(
      <>
        <Menu label="Off" items={ITEMS} disabled />
        <Menu label="Empty" items={[]} />
        <Menu label="Only a line" items={["separator"]} />
      </>,
    );
    for (const button of screen.getByRole("button").elements()) {
      expect(button.matches(":disabled")).toBe(true);
    }
    expect(screen.getByRole("button").elements()).toHaveLength(3);
  });

  it("draws separators only between actions, once", async () => {
    const [a, b] = many(2);
    if (a === undefined || b === undefined) {
      throw new Error("no items");
    }
    await render(
      <Menu
        label="File"
        items={["separator", a, "separator", "separator", b, "separator", "separator"]}
      />,
    );
    const rows = [...query('[role="menu"]').children].map((row) => row.textContent || row.role);
    expect(rows).toEqual(["Action 1", "separator", "Action 2"]);
  });

  it("closes and focuses the button when the focused action goes away", async () => {
    const screen = await render(<Menu label="File" items={many(3)} />);
    await openWith("{Enter}", "Action 1");
    await userEvent.keyboard("{ArrowDown}");
    // Another action going away leaves the menu and focus alone.
    await screen.rerender(<Menu label="File" items={many(3).slice(1)} />);
    expect([isOpen(), focused()]).toEqual([true, "Action 2"]);
    await screen.rerender(<Menu label="File" items={many(3).slice(2)} />);
    expect([isOpen(), focused()]).toEqual([false, "File▾"]);
  });

  it("closes when it's disabled while open", async () => {
    const screen = await render(<Menu label="File" items={ITEMS} />);
    await openWith("{Enter}");
    await screen.rerender(<Menu label="File" items={ITEMS} disabled />);
    expect(isOpen()).toBe(false);
  });
});
