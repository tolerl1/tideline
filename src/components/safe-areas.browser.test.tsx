// The parts at a screen's edges stay clear of its safe areas: the status bar, the camera and the home
// indicator (D-482). Chromium pretends to have them whatever the page's viewport tag says, so this doesn't
// show that a page asks for the full screen. The capsule's are in floating.browser.test.tsx.
import "../tokens.css";
import "../components.css";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GROUPS, PAGE_NAMES, TABS } from "../../test/nav-fixtures.js";
import { isChromium, setSafeArea } from "../../test/emulate.js";
import { findIn } from "../../test/find.js";
import { Button } from "./button/Button.js";
import { Input } from "./field/Input.js";
import { Menu } from "./menu/Menu.js";
import { BottomNav } from "./nav/BottomNav.js";
import { Sidebar } from "./nav/Sidebar.js";
import { Popover } from "./popover/Popover.js";
import { PickerSheet } from "./sheet/PickerSheet.js";
import { Sheet } from "./sheet/Sheet.js";

// Read final places, not ones partway through an animation. A style, not the device's reduced motion, which
// can reach the next test file.
const noMotion = document.createElement("style");
noMotion.textContent = "*, *::before, *::after { animation: none !important; }";
document.head.append(noMotion);

const none = (): void => {};

interface Area {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
interface Screen {
  name: string;
  width: number;
  height: number;
  area: Area;
}

const UPRIGHT: Screen = {
  name: "an upright phone",
  width: 390,
  height: 844,
  area: { top: 59, right: 0, bottom: 34, left: 0 },
};
const ZOOMED: Screen = {
  name: "a zoomed phone on its side",
  width: 693,
  height: 320,
  area: { top: 0, right: 47, bottom: 21, left: 47 },
};
const SIDE: Screen = {
  name: "a phone on its side",
  width: 844,
  height: 390,
  area: { top: 0, right: 59, bottom: 21, left: 59 },
};
const TABLET: Screen = {
  name: "a tablet",
  width: 1024,
  height: 768,
  area: { top: 32, right: 0, bottom: 20, left: 0 },
};
/** Four different areas, so one side's can't stand in for another's. */
const UNEVEN: Screen = {
  name: "a screen with uneven areas",
  width: 844,
  height: 600,
  area: { top: 50, right: 30, bottom: 40, left: 70 },
};
const DIRECTIONS = ["ltr", "rtl"] as const;
/** Each screen in both text directions, for `it.each`. */
const bothWays = (...screens: Screen[]) =>
  screens.flatMap(({ name, width, height, area }) =>
    DIRECTIONS.map((dir) => ({ name, width, height, area, dir })),
  );

async function show({ width, height, area }: Screen): Promise<void> {
  await page.viewport(width, height);
  await setSafeArea({ ...area });
}

/** How far a box is outside the safe areas, or 0; half a pixel is rounding. */
function outside(part: Element, { area }: Screen): number {
  const { top, right, bottom, left } = part.getBoundingClientRect();
  const most = Math.max(
    area.top - top,
    area.left - left,
    right - (window.innerWidth - area.right),
    bottom - (window.innerHeight - area.bottom),
  );
  return most > 0.5 ? most : 0;
}

/** What's in a part, each scrolled as near its middle as it goes, and still outside the safe areas. */
function partsOutside(part: Element, screen: Screen): string[] {
  const parts = [...part.querySelectorAll("h2, h3, p, a, button, input, label")].filter(
    (item) => item.getBoundingClientRect().height > 2,
  );
  expect(parts.length).toBeGreaterThan(2);
  return parts
    .filter((item) => {
      item.scrollIntoView({ block: "center" });
      return outside(item, screen) > 0;
    })
    .map((item) => `${item.tagName} ${item.textContent}`);
}

const dialog = (): HTMLElement => findIn("dialog[open]");
/** How far the open sheet ends above the screen's foot. */
const dialogAbove = (): number => window.innerHeight - dialog().getBoundingClientRect().bottom;
const fieldWidth = (): number => findIn("dialog input").getBoundingClientRect().width;
/** The Sidebar's room above and below. */
const sidebarRoom = (): number[] => {
  const { top, bottom } = findIn(".tl-sidebar").getBoundingClientRect();
  return [top, window.innerHeight - bottom];
};
const lines = (count: number): React.ReactNode =>
  Array.from({ length: count }, (_, at) => <p key={at}>Line {at + 1} of the notes</p>);
const actions = (
  <>
    <Button variant="outline" size="lg">
      Cancel
    </Button>
    <Button variant="accent" size="lg">
      Save
    </Button>
  </>
);

/** A long sheet at the end edge. */
const drawer = (dir: string): React.ReactNode => (
  <Sheet open onClose={none} title="Edit" placement="end" actions={actions} dir={dir}>
    <Input aria-label="Name" />
    {lines(40)}
  </Sheet>
);

beforeEach(() => {
  window.scrollTo(0, 0);
});

afterEach(async () => {
  await setSafeArea({});
});

describe.skipIf(!isChromium)("a sheet and the safe areas", () => {
  it.each(bothWays(UPRIGHT, ZOOMED, SIDE, TABLET, UNEVEN))(
    "short or taller than the screen, it's clear of them on $name, in $dir text",
    async ({ dir, ...screen }) => {
      await show(screen);
      const sheet = (count: number): React.ReactNode => (
        <Sheet open onClose={none} title="Notes" actions={actions} dir={dir}>
          {lines(count)}
        </Sheet>
      );
      const { rerender } = await render(sheet(1));
      expect(outside(dialog(), screen)).toBe(0);
      expect(partsOutside(dialog(), screen)).toEqual([]);
      await rerender(sheet(60));
      expect(dialog().scrollHeight).toBeGreaterThan(dialog().clientHeight);
      expect(outside(dialog(), screen)).toBe(0);
      expect(partsOutside(dialog(), screen)).toEqual([]);
    },
  );

  describe.each(["auto", "end"] as const)("placed %s", (placement) => {
    it.each(bothWays(UPRIGHT, ZOOMED, SIDE, TABLET, UNEVEN))(
      "scrolled anywhere, its title, × and buttons are clear of them on $name, in $dir text",
      async ({ dir, ...screen }) => {
        await show(screen);
        await render(
          <Sheet
            open
            onClose={none}
            title="Notes"
            placement={placement}
            actions={actions}
            dir={dir}
          >
            {lines(60)}
          </Sheet>,
        );
        const end = dialog().scrollHeight - dialog().clientHeight;
        for (const to of [0, end / 2, end]) {
          dialog().scrollTop = to;
          const pinned = [
            ...dialog().querySelectorAll(".tl-sheet__header button, .tl-sheet__actions button"),
          ];
          expect(pinned.length).toBe(placement === "end" ? 3 : 2);
          expect(pinned.map((part) => outside(part, screen))).toEqual(pinned.map(() => 0));
          const title = findIn(".tl-sheet__title", dialog());
          const text = document.createRange();
          text.selectNodeContents(title);
          expect(text.getBoundingClientRect().top).toBeGreaterThanOrEqual(screen.area.top);
        }
      },
    );
  });

  it("ends at a phone's safe area, not 12px above it (D-483), and at 12px with a smaller one", async () => {
    await show(UPRIGHT);
    await render(
      <Sheet open onClose={none} title="Notes" actions={actions}>
        {lines(1)}
      </Sheet>,
    );
    await expect.poll(dialogAbove).toBe(34);
    await setSafeArea({ bottom: 5 });
    await expect.poll(dialogAbove).toBe(12);
  });

  it.each(bothWays(UPRIGHT, SIDE, UNEVEN))(
    "as a picker, it's clear of them on $name, in $dir text",
    async ({ dir, ...screen }) => {
      await show(screen);
      await render(
        <div dir={dir}>
          <PickerSheet
            open
            onClose={none}
            title="Move to folder"
            legend="Folder"
            options={PAGE_NAMES.map((name) => ({ value: name, label: name }))}
            onApply={none}
          />
        </div>,
      );
      expect(outside(dialog(), screen)).toBe(0);
      expect(partsOutside(dialog(), screen)).toEqual([]);
    },
  );
});

describe.skipIf(!isChromium)("a sheet at the end edge and the safe areas", () => {
  it.each(bothWays(UPRIGHT, ZOOMED, SIDE, TABLET, UNEVEN))(
    "its title, ×, fields and buttons are clear of them on $name, in $dir text",
    async ({ dir, ...screen }) => {
      await show(screen);
      await render(drawer(dir));
      expect(partsOutside(dialog(), screen)).toEqual([]);
      // The panel itself still reaches the screen's edges.
      const box = dialog().getBoundingClientRect();
      expect([box.top, box.bottom]).toEqual([0, window.innerHeight]);
      expect(dir === "rtl" ? box.left : box.right).toBe(dir === "rtl" ? 0 : window.innerWidth);
    },
  );

  it.each(bothWays(ZOOMED, SIDE, TABLET, UNEVEN))(
    "keeps its fields as wide as without them on $name, in $dir text (D-484)",
    async ({ dir, ...screen }) => {
      await page.viewport(screen.width, screen.height);
      await render(drawer(dir));
      const before = fieldWidth();
      await setSafeArea({ ...screen.area });
      await expect
        .poll(() => Number.parseFloat(getComputedStyle(dialog()).paddingBottom))
        .toBeGreaterThan(16);
      expect(fieldWidth()).toBeCloseTo(before, 1);
    },
  );
});

describe.skipIf(!isChromium)("the navigation and the safe areas", () => {
  it.each(bothWays(UPRIGHT, ZOOMED, { ...UNEVEN, width: 700 }))(
    "the More sheet's title, Close and links are clear of them on $name, in $dir text",
    async ({ dir, ...screen }) => {
      await show(screen);
      const { getByRole } = await render(
        <div dir={dir}>
          <BottomNav items={TABS} groups={GROUPS} />
        </div>,
      );
      await userEvent.click(getByRole("button", { name: "More" }));
      await expect.element(getByRole("dialog")).toBeVisible();
      expect(dialog().querySelectorAll("a")).toHaveLength(PAGE_NAMES.length);
      expect(partsOutside(dialog(), screen)).toEqual([]);
      // The sheet itself still reaches the screen's edges.
      const box = dialog().getBoundingClientRect();
      expect([box.left, box.right, box.bottom]).toEqual([0, screen.width, screen.height]);
    },
  );

  it.each(bothWays(SIDE, TABLET, UNEVEN))(
    "a long Sidebar sticks 20px inside them on $name, in $dir text",
    async ({ dir, ...screen }) => {
      await show(screen);
      const long = Array.from({ length: 8 }, (_, at) => ({
        heading: `Shelf ${at + 1}`,
        items: [{ href: `#shelf-${at + 1}`, label: "Books" }],
      }));
      await render(
        <div dir={dir} style={{ blockSize: 3000, inlineSize: 200, paddingBlockStart: 200 }}>
          <Sidebar groups={long} header="Workspace" />
        </div>,
      );
      window.scrollTo(0, 1000);
      await expect.poll(sidebarRoom).toEqual([20 + screen.area.top, 20 + screen.area.bottom]);
    },
  );
});

/** Takes away a part's `@supports` rule, as in a browser that can't attach it, until the returned call. */
function withoutAnchors(name: string): () => void {
  for (const sheet of document.styleSheets) {
    const at = [...sheet.cssRules].findIndex(
      (rule) => rule instanceof CSSSupportsRule && rule.conditionText.includes(name),
    );
    const rule = sheet.cssRules[at];
    if (rule !== undefined) {
      const { cssText } = rule;
      sheet.deleteRule(at);
      return () => sheet.insertRule(cssText, at);
    }
  }
  throw new Error(`no @supports rule for ${name}`);
}

describe.skipIf(!isChromium).each([
  {
    name: "a Menu",
    anchor: "--tl-menu",
    list: ".tl-menu__list",
    part: (count: number) => (
      <Menu
        label="File"
        items={Array.from({ length: count }, (_, at) => ({
          label: `Move to the folder ${at + 1}`,
          onSelect: none,
        }))}
      />
    ),
  },
  {
    name: "a Popover",
    anchor: "--tl-popover",
    list: ".tl-popover__panel",
    part: (count: number) => <Popover label="File">{lines(count)}</Popover>,
  },
])("$name and the safe areas", ({ anchor, list, part }) => {
  /** Opens it with its button at each place on the screen in turn, and lists the wrong ones. */
  async function wrongPlaces(
    { dir, ...screen }: Screen & { dir: string },
    count: number,
  ): Promise<string[]> {
    await show(screen);
    await render(
      <div dir={dir} data-spot="" style={{ position: "fixed" }}>
        {part(count)}
      </div>,
    );
    const spot = findIn("[data-spot]");
    const button = findIn("button", spot);
    const open = findIn(list);
    const { width, height } = button.getBoundingClientRect();
    const steps = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
    const wrong: string[] = [];
    for (const x of steps) {
      for (const y of steps) {
        spot.style.left = `${x * (window.innerWidth - width)}px`;
        spot.style.top = `${y * (window.innerHeight - height)}px`;
        button.click();
        expect(open.matches(":popover-open")).toBe(true);
        const box = open.getBoundingClientRect();
        const from = button.getBoundingClientRect();
        const covers =
          box.top < from.bottom &&
          box.bottom > from.top &&
          box.left < from.right &&
          box.right > from.left;
        if (outside(open, screen) > 0 || (covers && outside(button, screen) === 0)) {
          wrong.push(`${x} ${y}: ${JSON.stringify(box)}`);
        }
        open.hidePopover();
      }
    }
    // More than fits scrolls.
    button.click();
    expect(open.scrollHeight > open.clientHeight).toBe(count > 10);
    open.hidePopover();
    return wrong;
  }

  it.each(bothWays(UPRIGHT, ZOOMED, SIDE, TABLET, UNEVEN))(
    "opens inside them wherever its button is on $name, in $dir text",
    async (screen) => {
      expect(await wrongPlaces(screen, 2)).toEqual([]);
    },
  );

  it.each(bothWays(UPRIGHT, SIDE, UNEVEN))(
    "opens inside them when it's too tall, wherever its button is on $name, in $dir text",
    async (screen) => {
      expect(await wrongPlaces(screen, 40)).toEqual([]);
    },
  );

  it.each(bothWays(UPRIGHT, SIDE, UNEVEN))(
    "is clear of them along the screen's foot where it can't be attached, on $name, in $dir text",
    async ({ dir, ...screen }) => {
      const restore = withoutAnchors(anchor);
      try {
        await show(screen);
        await render(<div dir={dir}>{part(60)}</div>);
        findIn("button").click();
        const open = findIn(list);
        expect(outside(open, screen)).toBe(0);
        expect(window.innerHeight - open.getBoundingClientRect().bottom).toBe(
          Math.max(12, screen.area.bottom),
        );
      } finally {
        restore();
      }
    },
  );
});
